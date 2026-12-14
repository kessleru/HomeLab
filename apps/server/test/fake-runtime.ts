import { PassThrough } from "node:stream";
import type { ContainerPlan, NetworkPlan } from "../src/docker/planner.js";
import type { ExecOptions, ExecResult, Runtime, ShellSession } from "../src/docker/runtime.js";

export interface ExecCall {
  container: string;
  script: string;
  opts: ExecOptions;
}

/** Runtime em memória: registra chamadas e responde exec conforme regras do teste. */
export class FakeRuntime implements Runtime {
  dockerStatus: "ok" | "parado" | "permissao" = "ok";
  images = new Set<string>(["homelab-sim/node:1"]);
  networks: NetworkPlan[] = [];
  containers: ContainerPlan[] = [];
  execs: ExecCall[] = [];
  removed: string[] = [];
  /** Decide o resultado de cada exec; padrão: sucesso. */
  onExec: (call: ExecCall) => Partial<ExecResult> = () => ({});

  async status() {
    return this.dockerStatus;
  }
  async imageExists(image: string) {
    return this.images.has(image);
  }
  async createNetwork(plan: NetworkPlan) {
    this.networks.push(plan);
  }
  async createContainer(plan: ContainerPlan) {
    this.containers.push(plan);
  }
  async exec(container: string, script: string, opts: ExecOptions = {}): Promise<ExecResult> {
    const call = { container, script, opts };
    this.execs.push(call);
    return { exitCode: 0, stdout: "", stderr: "", timedOut: false, ...this.onExec(call) };
  }
  /** Linhas que o execStream entrega, por container. */
  streamLines: Record<string, string[]> = {};
  async execStream(container: string, script: string, onLine: (line: string) => void): Promise<() => void> {
    this.execs.push({ container, script, opts: {} });
    for (const line of this.streamLines[container] ?? []) onLine(line);
    return () => undefined;
  }
  async openShell(): Promise<ShellSession> {
    return { stream: new PassThrough(), resize: async () => undefined, hangup: async () => undefined };
  }
  async isRunning() {
    return true;
  }
  async removeByLabel(label: string) {
    this.removed.push(label);
    const [, value] = label.split("=");
    this.containers = this.containers.filter((c) => !Object.values(c.labels).includes(value ?? ""));
    this.networks = this.networks.filter((n) => !Object.values(n.labels).includes(value ?? ""));
  }
}
