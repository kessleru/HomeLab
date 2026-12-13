import { beforeEach, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadCases } from "@homelab/shared/loader";
import type { Case } from "@homelab/shared";
import { LabManager } from "../src/labs.js";
import { planLab } from "../src/docker/planner.js";
import { PRELUDE } from "../src/prelude.js";
import { FakeRuntime } from "./fake-runtime.js";

const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));
const IMAGE = "homelab-sim/node:1";

let cases: Map<string, Case>;
let runtime: FakeRuntime;
let labs: LabManager;
let counter: number;

beforeEach(async () => {
  cases = new Map((await loadCases(casesDir)).map((c) => [c.id, c]));
  runtime = new FakeRuntime();
  counter = 0;
  labs = new LabManager(runtime, cases, IMAGE, () => `lab${++counter}`);
});

describe("planLab", () => {
  it("gera nomes, gateways e interfaces extras do roteador", () => {
    const plan = planLab(cases.get("padaria-firewall")!, "abc123", IMAGE);
    expect(plan.networks.map((n) => [n.name, n.gateway])).toEqual([
      ["hls-abc123-lan", "10.10.1.254"],
      ["hls-abc123-dmz", "10.10.2.254"],
    ]);
    const router = plan.containers.find((c) => c.nodeId === "roteador")!;
    expect(router.primary).toEqual({ network: "hls-abc123-lan", ip: "10.10.1.1" });
    expect(router.extra).toEqual([{ network: "hls-abc123-dmz", ip: "10.10.2.1" }]);
    expect(router.sysctls).toEqual({ "net.ipv4.ip_forward": "1" });
    expect(router.labels["homelab-sim.lab"]).toBe("abc123");
  });

  it("repassa disco limitado (tmpfs)", () => {
    const plan = planLab(cases.get("disco-cheio")!, "x", IMAGE);
    expect(plan.containers[0]!.tmpfs).toEqual({ "/var/log": "size=16m" });
  });
});

describe("LabManager", () => {
  it("sobe o lab: redes, containers, preparação e setup na ordem", async () => {
    const state = await labs.start("nome-errado");
    expect(state.status).toBe("pronto");
    expect(runtime.networks).toHaveLength(1);
    expect(runtime.containers.map((c) => c.nodeId)).toEqual(["caixa", "web"]);

    const scripts = runtime.execs.map((e) => e.script);
    expect(scripts.slice(0, 2)).toEqual([PRELUDE, PRELUDE]);
    const detached = runtime.execs.filter((e) => e.opts.detach).map((e) => e.script);
    expect(detached).toEqual(["mini-web 80 /www"]);
  });

  it("subir outro caso derruba o lab anterior", async () => {
    const a = await labs.start("nome-errado");
    const b = await labs.start("disco-cheio");
    expect(runtime.removed).toContain(`homelab-sim.lab=${a.id}`);
    expect(labs.current()?.id).toBe(b.id);
  });

  it("se o setup falha, limpa tudo e explica onde falhou", async () => {
    runtime.onExec = (call) =>
      call.script.includes("mkdir -p /var/log/app") ? { exitCode: 1, stderr: "permissão negada" } : {};
    await expect(labs.start("disco-cheio")).rejects.toThrow(/passo 1 do setup.*permissão negada/);
    expect(labs.current()).toBeUndefined();
    expect(runtime.removed).toContain("homelab-sim.lab=lab1");
  });

  it("avisa quando o Docker está parado ou falta a imagem", async () => {
    runtime.dockerUp = false;
    await expect(labs.start("disco-cheio")).rejects.toThrow(/Docker/);
    runtime.dockerUp = true;
    runtime.images.clear();
    await expect(labs.start("disco-cheio")).rejects.toThrow(/npm run image/);
  });

  it("verificação item a item: mensagem amigável e sem vazar o comando", async () => {
    const lab = await labs.start("disco-cheio");
    runtime.onExec = (call) => (call.script.startsWith("test -f") ? { exitCode: 1 } : {});
    const result = await labs.check(lab.id);
    expect(result.passed).toBe(false);
    const failed = result.items.filter((i) => !i.passed);
    expect(failed.map((i) => i.id)).toEqual(["log-preservado"]);
    expect(failed[0]!.message).toMatch(/sumiu/);
    expect(JSON.stringify(result)).not.toContain("test -f");
  });

  it("confere o texto esperado na saída", async () => {
    const lab = await labs.start("nome-errado");
    runtime.onExec = () => ({ stdout: "<h1>outro site</h1>" });
    expect((await labs.check(lab.id)).passed).toBe(false);
    runtime.onExec = () => ({ stdout: "<h1>Padaria Pão Quente</h1>" });
    expect((await labs.check(lab.id)).passed).toBe(true);
  });

  it("verificação que estoura o tempo conta como falha", async () => {
    const lab = await labs.start("nome-errado");
    runtime.onExec = () => ({ timedOut: true, exitCode: -1 });
    const r = await labs.check(lab.id);
    expect(r.items[0]!.message).toMatch(/demorou demais/);
  });

  it("lab antigo ou nó desconhecido geram erro 404", async () => {
    const lab = await labs.start("nome-errado");
    expect(() => labs.containerFor(lab.id, "nao-existe")).toThrow(/Nó desconhecido/);
    await labs.destroy(lab.id);
    expect(() => labs.get(lab.id)).toThrow(/não está mais ativo/);
  });

  it("cliques simultâneos não sobem dois labs ao mesmo tempo", async () => {
    const [a, b] = await Promise.all([labs.start("nome-errado"), labs.start("nome-errado")]);
    expect(a.id).not.toBe(b.id);
    expect(labs.current()?.id).toBe(b.id);
    expect(runtime.containers.every((c) => c.labels["homelab-sim.lab"] === b.id)).toBe(true);
  });
});
