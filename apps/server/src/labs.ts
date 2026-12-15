import { randomBytes } from "node:crypto";
import { newFlag, sameAnswer } from "@homelab/shared";
import type { AnswerResult, Check, CheckItemResult, CheckResult, LabLog, LabLogLine, LabSpec, LabState } from "@homelab/shared";
import { LABEL_APP, LABEL_LAB, planLab, type LabPlan } from "./docker/planner.js";
import type { Runtime } from "./docker/runtime.js";
import { PRELUDE } from "./prelude.js";

export class LabError extends Error {
  constructor(
    message: string,
    public readonly status = 500,
  ) {
    super(message);
    this.name = "LabError";
  }
}

interface ActiveLab {
  state: LabState;
  plan: LabPlan;
  spec: LabSpec;
  /** Flags desta subida, por passo (só desafios). Nunca saem do servidor. */
  flags: Record<string, string>;
}

const SETUP_TIMEOUT_MS = 60_000;

/**
 * Sobe, verifica e derruba labs. Um lab por vez: as sub-redes dos casos se repetem,
 * então dois labs ao mesmo tempo brigariam pelos mesmos endereços.
 */
export class LabManager {
  private active: ActiveLab | undefined;
  private logLines: LabLogLine[] = [];
  private logSeq = 0;
  private logRun = 0;
  private logDone = true;

  private log(kind: LabLogLine["kind"], text: string): void {
    this.logLines.push({ seq: ++this.logSeq, kind, text });
    if (this.logLines.length > 400) this.logLines.shift();
  }

  /** Linhas do registro de subida depois de `after` (o que já foi mostrado não volta). */
  logSince(after: number): LabLog {
    return { lines: this.logLines.filter((l) => l.seq > after), last: this.logSeq, run: this.logRun, done: this.logDone };
  }
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly runtime: Runtime,
    private readonly specs: Map<string, LabSpec>,
    private readonly image: string,
    private readonly newId: () => string = () => randomBytes(3).toString("hex"),
    private readonly makeFlag: () => string = () => newFlag(),
  ) {}

  /** Executa uma operação por vez (evita corrida com cliques repetidos). */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Acrescenta um lab que só existe a partir de agora (as missões do dia). */
  register(spec: LabSpec): void {
    this.specs.set(spec.id, spec);
  }

  current(): LabState | undefined {
    return this.active?.state;
  }

  get(labId: string): ActiveLab {
    if (!this.active || this.active.state.id !== labId) {
      throw new LabError("Este lab não está mais ativo. Suba o caso de novo.", 404);
    }
    return this.active;
  }

  /** Containers do lab com as redes e IPs de cada um, para a captura de tráfego. */
  captureTargets(labId: string): { nodeId: string; container: string; ips: Record<string, string> }[] {
    const lab = this.get(labId);
    const netId = new Map(lab.plan.networks.map((n) => [n.name, n.networkId]));
    return lab.plan.containers.map((c) => ({
      nodeId: c.nodeId,
      container: c.name,
      ips: Object.fromEntries([c.primary, ...c.extra].map((a) => [a.ip, netId.get(a.network) ?? a.network])),
    }));
  }

  containerFor(labId: string, nodeId: string): string {
    const lab = this.get(labId);
    const c = lab.plan.containers.find((x) => x.nodeId === nodeId);
    if (!c) throw new LabError(`Nó desconhecido: ${nodeId}`, 404);
    return c.name;
  }

  start(caseId: string): Promise<LabState> {
    return this.serial(async () => {
      const spec = this.specs.get(caseId);
      if (!spec) throw new LabError(`Lab não encontrado: ${caseId}`, 404);

      const docker = await this.runtime.status();
      if (docker === "permissao") {
        throw new LabError(
          "Seu usuário não tem permissão para usar o Docker. Rode: sudo usermod -aG docker $USER e depois saia e entre de novo na sessão.",
          503,
        );
      }
      if (docker === "parado") {
        throw new LabError("O Docker não está rodando. Inicie com: sudo systemctl start docker", 503);
      }
      const images = new Set(spec.nodes.map((n) => n.image ?? this.image));
      for (const image of images) {
        if (!(await this.runtime.imageExists(image))) {
          throw new LabError(`A imagem ${image} não existe. Rode "npm run image" na pasta do projeto.`, 503);
        }
      }

      const t0 = Date.now();
      this.logLines = [];
      this.logRun++;
      this.logDone = false;
      this.log("info", `Subindo o lab "${caseId}" com ${spec.nodes.length} ${spec.nodes.length === 1 ? "máquina" : "máquinas"}`);
      if (this.active) {
        // Sai de "ativo" antes de derrubar: terminal, Raio-X e verificação do lab antigo recebem "não está mais
        // ativo" em vez do erro cru do Docker sobre container sendo removido.
        const old = this.active.state.id;
        this.active = undefined;
        this.log("info", "Derrubando o lab anterior");
        await this.teardown(old);
      }

      const labId = this.newId();
      const plan = planLab(spec, labId, this.image);
      const state: LabState = {
        id: labId,
        caseId,
        status: "subindo",
        nodes: plan.containers.map((c) => ({ id: c.nodeId, container: c.name, running: false })),
        startedAt: new Date().toISOString(),
      };
      const flags = Object.fromEntries((spec.steps ?? []).filter((s) => s.type === "flag").map((s) => [s.id, this.makeFlag()]));
      this.active = { state, plan, spec, flags };

      try {
        for (const net of plan.networks) {
          this.log("cmd", `docker network create --subnet ${net.subnet} --gateway ${net.gateway} ${net.name}`);
          await this.runtime.createNetwork(net);
          this.log("ok", `rede ${net.networkId} pronta (${net.subnet})`);
        }
        for (const c of plan.containers) {
          const extra = c.extra.map((a) => ` + ${a.ip}`).join("");
          this.log("cmd", `docker run -d --name ${c.name} --hostname ${c.hostname} --ip ${c.primary.ip} ${c.image}`);
          await this.runtime.createContainer(c);
          this.log("ok", `máquina ${c.nodeId} ligada em ${c.primary.ip}${extra}`);
        }
        for (const c of plan.containers) {
          this.log("info", `[${c.nodeId}] instalando as ferramentas do lab (mini-web)`);
          await this.mustRun(c.name, PRELUDE, `preparar o nó ${c.nodeId}`);
        }
        for (const [i, step] of spec.setup.entries()) {
          this.log("info", `[${step.node}] preparando o cenário, passo ${i + 1} de ${spec.setup.length}`);
          const container = plan.containers.find((c) => c.nodeId === step.node)!.name;
          const run = step.run.replace(/\{\{FLAG:([a-z0-9-]+)\}\}/g, (_m, id: string) => flags[id] ?? "");
          if (step.detach) {
            await this.runtime.exec(container, run, { detach: true });
          } else {
            await this.mustRun(container, run, `passo ${i + 1} do setup (nó ${step.node})`);
          }
        }
        state.nodes = await Promise.all(
          plan.containers.map(async (c) => ({
            id: c.nodeId,
            container: c.name,
            running: await this.runtime.isRunning(c.name),
          })),
        );
        for (const c of plan.containers) {
          this.log("cmd", `[${c.nodeId}] ip -4 -o addr`);
          const r = await this.runtime
            .exec(c.name, "ip -4 -o addr show 2>/dev/null | awk '$2 != \"lo\" {print $2, $4}'", { timeoutMs: 5000 })
            .catch(() => undefined);
          for (const line of (r?.stdout ?? "").trim().split("\n").filter(Boolean)) this.log("out", `  ${line}`);
        }
        state.status = "pronto";
        this.logDone = true;
        this.log("ok", `Lab pronto em ${((Date.now() - t0) / 1000).toFixed(1).replace(".", ",")} s. Clique numa máquina para abrir o terminal.`);
        return { ...state };
      } catch (err) {
        await this.runtime.removeByLabel(`${LABEL_LAB}=${labId}`).catch(() => undefined);
        this.active = undefined;
        this.logDone = true;
        this.log("erro", err instanceof Error ? err.message : String(err));
        if (err instanceof LabError) throw err;
        throw friendlyDockerError(err as Error, spec);
      }
    });
  }

  private async mustRun(container: string, script: string, what: string): Promise<void> {
    const r = await this.runtime.exec(container, script, { timeoutMs: SETUP_TIMEOUT_MS });
    if (r.timedOut) throw new LabError(`Tempo esgotado ao ${what}.`);
    if (r.exitCode !== 0) {
      const detail = (r.stderr || r.stdout).trim().split("\n").slice(-3).join(" | ");
      throw new LabError(`Falha ao ${what} (código ${r.exitCode}): ${detail}`);
    }
  }

  destroy(labId: string): Promise<void> {
    return this.serial(() => this.teardown(labId));
  }

  private async teardown(labId: string): Promise<void> {
    await this.runtime.removeByLabel(`${LABEL_LAB}=${labId}`);
    if (this.active?.state.id === labId) this.active = undefined;
  }

  /** Remove tudo que o app criou (inclusive restos de execuções que travaram). */
  async cleanupAll(): Promise<void> {
    await this.runtime.removeByLabel(`${LABEL_APP}=1`);
    this.active = undefined;
  }

  async check(labId: string): Promise<CheckResult> {
    const lab = this.get(labId);
    const items: CheckItemResult[] = [];
    for (const check of lab.spec.checks) items.push(await this.runCheck(lab, check));
    const passed = items.every((i) => i.passed);
    const debrief = passed ? lab.spec.debrief?.() : undefined;
    return { passed, items, checkedAt: new Date().toISOString(), ...(debrief ? { debrief } : {}) };
  }

  /** Confere uma verificação só (usado pelos blocos "try" das lições). */
  async checkOne(labId: string, checkId: string): Promise<CheckItemResult> {
    const lab = this.get(labId);
    const check = lab.spec.checks.find((c) => c.id === checkId);
    if (!check) throw new LabError(`Verificação não encontrada: ${checkId}`, 404);
    return this.runCheck(lab, check);
  }

  /**
   * Confere a flag ou a resposta de um desafio. Na resposta, o check "resolvido" roda na máquina e escreve a
   * resposta certa; o que a pessoa digitou é comparado com isso, e a resposta certa nunca vai para o navegador.
   */
  async answer(labId: string, stepId: string, typed: string): Promise<AnswerResult> {
    const lab = this.get(labId);
    const step = lab.spec.steps?.find((x) => x.id === stepId);
    if (!step) throw new LabError(`Passo desconhecido: ${stepId}`, 404);
    if (step.type === "flag") return { correct: sameAnswer(typed, lab.flags[stepId] ?? "") };
    const check = lab.spec.checks.find((c) => c.id === stepId);
    if (!check) throw new LabError("Este passo não tem conferência.", 400);
    if (step.type === "estado") return { correct: (await this.runCheck(lab, check)).passed };
    const container = lab.plan.containers.find((c) => c.nodeId === check.node)!.name;
    const r = await this.runtime.exec(container, check.run, { timeoutMs: check.timeoutSec * 1000 }).catch(() => {
      throw new LabError(`A máquina ${check.node} não respondeu. Se o lab caiu, suba de novo.`, 409);
    });
    return { correct: !r.timedOut && r.exitCode === 0 && sameAnswer(typed, r.stdout) };
  }

  private async runCheck(lab: ActiveLab, check: Check): Promise<CheckItemResult> {
    const container = lab.plan.containers.find((c) => c.nodeId === check.node)!.name;
    const r = await this.runtime.exec(container, check.run, { timeoutMs: check.timeoutSec * 1000 }).catch(() => {
      throw new LabError(`A máquina ${check.node} não respondeu à verificação. Se o lab caiu, suba de novo.`, 409);
    });
    const exitOk = !r.timedOut && r.exitCode === check.expect.exitCode;
    const outOk = check.expect.stdoutIncludes ? r.stdout.includes(check.expect.stdoutIncludes) : true;
    const passed = exitOk && outOk;
    return {
      id: check.id,
      description: check.description,
      passed,
      ...(passed
        ? {}
        : { message: r.timedOut ? "A verificação demorou demais e foi interrompida." : (check.failHint ?? "Ainda não.") }),
    };
  }
}

/** Traduz erros comuns do Docker numa instrução do que fazer. */
export function friendlyDockerError(err: Error, caseDef: Pick<LabSpec, "networks">): LabError {
  const msg = err.message;
  if (/overlap/i.test(msg)) {
    const subnets = caseDef.networks.map((n) => n.subnet).join(", ");
    return new LabError(
      `Alguma sub-rede do caso (${subnets}) já está em uso na sua máquina: uma VPN, a rede de casa ou outra rede Docker. ` +
        "Veja as redes do Docker com: docker network ls. Se for de um lab antigo, reinicie o Homelab Sim (ele limpa ao iniciar).",
      409,
    );
  }
  if (/sysctl/i.test(msg) && /(not allowed|permission denied|operation not permitted)/i.test(msg)) {
    return new LabError(
      "O Docker recusou ligar o encaminhamento de pacotes do roteador. Isso acontece no Docker sem root (rootless); use o Docker normal do sistema.",
      500,
    );
  }
  if (/no such image|pull access denied/i.test(msg)) {
    return new LabError('A imagem das máquinas não existe. Rode "npm run image" na pasta do projeto.', 503);
  }
  return new LabError(`Falha ao subir o lab: ${msg}`);
}
