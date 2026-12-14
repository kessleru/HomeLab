import Docker from "dockerode";
import { createInterface } from "node:readline";
import { PassThrough, type Duplex } from "node:stream";
import type { ContainerPlan, NetworkPlan } from "./planner.js";

export interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export interface ExecOptions {
  timeoutMs?: number;
  /** Roda em segundo plano e não espera o fim. */
  detach?: boolean;
}

export interface ShellSession {
  stream: Duplex;
  resize(cols: number, rows: number): Promise<void>;
  /** Fecha o shell como um SSH que cai: manda SIGHUP para o shell e para o que estava rodando na frente. */
  hangup(): Promise<void>;
}

let shellSeq = 0;

export type DockerStatus = "ok" | "parado" | "permissao";

/** Tudo o que o app precisa do Docker. Os testes usam uma versão falsa desta interface. */
export interface Runtime {
  /** ok, parado (sem daemon) ou permissao (o usuário não está no grupo docker). */
  status(): Promise<DockerStatus>;
  imageExists(image: string): Promise<boolean>;
  createNetwork(plan: NetworkPlan): Promise<void>;
  createContainer(plan: ContainerPlan): Promise<void>;
  exec(container: string, script: string, opts?: ExecOptions): Promise<ExecResult>;
  openShell(container: string): Promise<ShellSession>;
  /** Roda um comando longo e entrega cada linha da saída. Devolve a função que para de ler. */
  execStream(container: string, script: string, onLine: (line: string) => void, onEnd?: () => void): Promise<() => void>;
  isRunning(container: string): Promise<boolean>;
  /** Remove containers e redes com o rótulo indicado (ex.: "homelab-sim.lab=abc123"). */
  removeByLabel(label: string): Promise<void>;
}

const MAX_OUTPUT = 64 * 1024;

export class DockerRuntime implements Runtime {
  constructor(private readonly docker = new Docker()) {}

  async status(): Promise<DockerStatus> {
    try {
      await this.docker.ping();
      return "ok";
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      return code === "EACCES" || code === "EPERM" ? "permissao" : "parado";
    }
  }

  async imageExists(image: string): Promise<boolean> {
    try {
      await this.docker.getImage(image).inspect();
      return true;
    } catch {
      return false;
    }
  }

  async createNetwork(plan: NetworkPlan): Promise<void> {
    const base = {
      Name: plan.name,
      Driver: "bridge",
      Labels: plan.labels,
      IPAM: { Config: [{ Subnet: plan.subnet, Gateway: plan.gateway }] },
    };
    try {
      await this.docker.createNetwork({
        ...base,
        Options: {
          // Sem isto, o Docker 28+ descarta pacotes roteados entre redes por um container
          // (o roteador do lab). O lab só escuta na própria máquina.
          "com.docker.network.bridge.gateway_mode_ipv4": "nat-unprotected",
        },
      });
    } catch (err) {
      // Docker antigo não conhece a opção, mas também não tem a proteção que ela desliga.
      if (!/gateway_mode/i.test((err as Error).message)) throw err;
      await this.docker.createNetwork(base);
    }
  }

  async createContainer(plan: ContainerPlan): Promise<void> {
    const container = await this.docker.createContainer({
      name: plan.name,
      Hostname: plan.hostname,
      Image: plan.image,
      Cmd: ["tail", "-f", "/dev/null"],
      Labels: plan.labels,
      Env: ["TERM=xterm-256color", "PS1=\\u@\\h:\\w\\$ "],
      HostConfig: {
        Init: true,
        NetworkMode: plan.primary.network,
        CapAdd: ["NET_ADMIN", "NET_RAW"],
        Sysctls: plan.sysctls,
        Tmpfs: plan.tmpfs,
        Memory: 256 * 1024 * 1024,
        PidsLimit: 256,
      },
      NetworkingConfig: {
        EndpointsConfig: {
          // Alias: as outras máquinas acham esta pelo nome do nó (ex.: ping web-1).
          [plan.primary.network]: { IPAMConfig: { IPv4Address: plan.primary.ip }, Aliases: [plan.hostname] },
        },
      },
    });
    for (const att of plan.extra) {
      await this.docker.getNetwork(att.network).connect({
        Container: container.id,
        EndpointConfig: { IPAMConfig: { IPv4Address: att.ip }, Aliases: [plan.hostname] },
      });
    }
    await container.start();
  }

  async exec(container: string, script: string, opts: ExecOptions = {}): Promise<ExecResult> {
    const c = this.docker.getContainer(container);
    const exec = await c.exec({
      Cmd: ["sh", "-c", script],
      AttachStdout: !opts.detach,
      AttachStderr: !opts.detach,
      Tty: false,
    });

    if (opts.detach) {
      await exec.start({ Detach: true });
      return { exitCode: 0, stdout: "", stderr: "", timedOut: false };
    }

    const stream = await exec.start({ hijack: true, stdin: false });
    const out = new PassThrough();
    const err = new PassThrough();
    let stdout = "";
    let stderr = "";
    out.on("data", (d: Buffer) => {
      if (stdout.length < MAX_OUTPUT) stdout += d.toString("utf8");
    });
    err.on("data", (d: Buffer) => {
      if (stderr.length < MAX_OUTPUT) stderr += d.toString("utf8");
    });
    this.docker.modem.demuxStream(stream, out, err);

    const timeoutMs = opts.timeoutMs ?? 30_000;
    const finished = await new Promise<boolean>((resolveDone) => {
      const timer = setTimeout(() => {
        stream.destroy();
        resolveDone(false);
      }, timeoutMs);
      stream.on("end", () => {
        clearTimeout(timer);
        resolveDone(true);
      });
      stream.on("error", () => {
        clearTimeout(timer);
        resolveDone(true);
      });
    });

    if (!finished) return { exitCode: -1, stdout, stderr, timedOut: true };
    const info = await exec.inspect();
    return { exitCode: info.ExitCode ?? -1, stdout, stderr, timedOut: false };
  }

  async execStream(
    container: string,
    script: string,
    onLine: (line: string) => void,
    onEnd?: () => void,
  ): Promise<() => void> {
    const exec = await this.docker.getContainer(container).exec({
      Cmd: ["sh", "-c", script],
      AttachStdout: true,
      AttachStderr: true,
      Tty: false,
    });
    const stream = await exec.start({ hijack: true, stdin: false });
    const out = new PassThrough();
    this.docker.modem.demuxStream(stream, out, new PassThrough());
    const lines = createInterface({ input: out });
    lines.on("line", onLine);
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      lines.close();
      onEnd?.();
    };
    stream.on("end", end);
    stream.on("error", end);
    return () => {
      stream.destroy();
      end();
    };
  }

  async openShell(container: string): Promise<ShellSession> {
    // O shell grava o próprio PID (o `exec` mantém o mesmo processo) para o hangup saber quem derrubar.
    // Sem isso, fechar a janela deixava o shell e um `ping` em primeiro plano rodando para sempre.
    const pidFile = `/tmp/.homelab-terminal-${process.pid}-${++shellSeq}.pid`;
    const exec = await this.docker.getContainer(container).exec({
      Cmd: ["sh", "-c", `echo $$ > ${pidFile}; if command -v bash >/dev/null 2>&1; then exec bash -l; else exec sh -l; fi`],
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: true,
      Env: ["TERM=xterm-256color"],
    });
    const stream = (await exec.start({ hijack: true, stdin: true, Tty: true })) as Duplex;
    return {
      stream,
      resize: async (cols, rows) => {
        await exec.resize({ w: cols, h: rows });
      },
      hangup: async () => {
        // Campo 8 de /proc/PID/stat é o grupo que está em primeiro plano no terminal (o `ping`, o `tail -f`).
        // Processos que a pessoa deixou em segundo plano com `( ... &)` sobrevivem, como num SSH de verdade.
        const script = [
          // O shell pode ainda não ter gravado o PID (a janela fechou logo depois de abrir): espera um pouco.
          `for i in 1 2 3 4 5 6 7 8 9 10; do [ -s ${pidFile} ] && break; sleep 0.1; done`,
          `p=$(cat ${pidFile} 2>/dev/null) || exit 0`,
          `rm -f ${pidFile}`,
          `[ -d /proc/$p ] || exit 0`,
          `fg=$(sed 's/.*) //' /proc/$p/stat | awk '{print $6}')`,
          `[ "$fg" -gt 0 ] 2>/dev/null && [ "$fg" != "$p" ] && kill -HUP -"$fg" 2>/dev/null`,
          `kill -HUP "$p" 2>/dev/null`,
          `sleep 1; [ -d /proc/$p ] && kill -KILL "$p" 2>/dev/null`,
          `exit 0`,
        ].join("\n");
        await this.exec(container, script, { timeoutMs: 5000 }).catch(() => undefined);
      },
    };
  }

  async isRunning(container: string): Promise<boolean> {
    try {
      const info = await this.docker.getContainer(container).inspect();
      return info.State.Running;
    } catch {
      return false;
    }
  }

  async removeByLabel(label: string): Promise<void> {
    const containers = await this.docker.listContainers({ all: true, filters: { label: [label] } });
    await Promise.all(
      containers.map((c) => this.docker.getContainer(c.Id).remove({ force: true }).catch(() => undefined)),
    );
    const networks = await this.docker.listNetworks({ filters: { label: [label] } });
    for (const n of networks) {
      await this.docker
        .getNetwork(n.Id)
        .remove()
        .catch(() => undefined);
    }
  }
}
