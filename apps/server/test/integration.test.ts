/**
 * Testes com Docker de verdade. Rodam só com DOCKER_IT=1 (npm run test:docker).
 *
 * Para cada caso: sobe o lab, confirma que a verificação FALHA no começo,
 * tenta o "atalho" errado (que deve continuar falhando), aplica a solução certa
 * (que deve passar) e confere que nada ficou para trás no Docker.
 *
 * HOMELAB_IT_IMAGE escolhe a imagem. Com alpine:3.20 (padrão) só rodam os casos
 * que não precisam de iptables; com a imagem do projeto (npm run image) rodam todos.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import Docker from "dockerode";
import { loadCases } from "@homelab/shared/loader";
import type { Case } from "@homelab/shared";
import { DockerRuntime } from "../src/docker/runtime.js";
import { LabManager } from "../src/labs.js";

const enabled = process.env.DOCKER_IT === "1";
const image = process.env.HOMELAB_IT_IMAGE ?? "alpine:3.20";
const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));

interface Scenario {
  needsIptables?: boolean;
  /** Comandos que parecem resolver, mas não deveriam passar. */
  shortcut?: Array<{ node: string; run: string }>;
  solution: Array<{ node: string; run: string }>;
}

const scenarios: Record<string, Scenario> = {
  "padaria-firewall": {
    needsIptables: true,
    shortcut: [{ node: "web", run: "iptables -F INPUT" }],
    solution: [
      // Volta ao estado do caso e então remove só a regra da porta 80.
      { node: "web", run: "iptables -A INPUT -p tcp --dport 8080 -j DROP" },
      { node: "web", run: "iptables -D INPUT -p tcp --dport 80 -j DROP 2>/dev/null; true" },
    ],
  },
  "disco-cheio": {
    shortcut: [{ node: "app", run: "pkill -f '[r]elatorio-debug'; rm -f /var/log/app/debug.log" }],
    solution: [{ node: "app", run: "pkill -f '[r]elatorio-debug'; : > /var/log/app/debug.log" }],
  },
  "nome-errado": {
    // /etc/hosts é montado pelo Docker: "sed -i" não consegue trocar o arquivo, então reescrevemos o conteúdo.
    solution: [
      {
        node: "caixa",
        run: "sed 's/^10.30.1.99 padaria.local/10.30.1.20 padaria.local/' /etc/hosts > /tmp/hosts && cat /tmp/hosts > /etc/hosts",
      },
    ],
  },
  "config-dobrou": {
    shortcut: [
      { node: "proxy", run: "pkill -f '[g]erador-features'; cp /etc/proxy/features.conf.ultima-boa /etc/proxy/features.conf" },
    ],
    // Passos separados de propósito: um "sh -c" que contém o caminho do gerador
    // casaria com o próprio pkill e mataria o shell da etapa.
    solution: [
      {
        node: "proxy",
        run: "sed -i 's#/var/lib/banco/\\*/features.txt#/var/lib/banco/default/features.txt#' /usr/local/bin/gerador-features",
      },
      { node: "proxy", run: "pkill -f '[g]erador-features'; true" },
      { node: "proxy", run: "cp /etc/proxy/features.conf.ultima-boa /etc/proxy/features.conf" },
      { node: "proxy", run: "(gerador-features > /dev/null 2>&1 &); sleep 3" },
    ],
  },
};

describe.runIf(enabled)("casos com Docker de verdade", () => {
  const runtime = new DockerRuntime();
  const docker = new Docker();
  let cases: Map<string, Case>;
  let labs: LabManager;

  beforeAll(async () => {
    cases = new Map((await loadCases(casesDir)).map((c) => [c.id, c]));
    labs = new LabManager(runtime, cases, image);
    await labs.cleanupAll();
  });

  afterAll(async () => {
    await labs.cleanupAll();
  });

  it("cada caso do repositório tem um cenário de teste", () => {
    expect([...cases.keys()].sort()).toEqual(Object.keys(scenarios).sort());
  });

  for (const [caseId, sc] of Object.entries(scenarios)) {
    const skip = sc.needsIptables && image.startsWith("alpine");
    it.skipIf(skip)(
      `${caseId}: falha no início, o atalho não passa e a solução passa`,
      async () => {
        const lab = await labs.start(caseId);
        expect(lab.status).toBe("pronto");
        const run = async (steps: Array<{ node: string; run: string }>) => {
          for (const s of steps) await runtime.exec(labs.containerFor(lab.id, s.node), s.run, { timeoutMs: 30_000 });
        };

        const before = await labs.check(lab.id);
        expect(before.passed, "o caso já começa resolvido").toBe(false);

        if (sc.shortcut) {
          await run(sc.shortcut);
          const afterShortcut = await labs.check(lab.id);
          expect(afterShortcut.passed, "o atalho não deveria passar").toBe(false);
          if (caseId !== "padaria-firewall" && caseId !== "config-dobrou") {
            // O atalho estraga o caso de vez (ex.: apagou o log): sobe de novo para testar a solução.
            await labs.destroy(lab.id);
            return void (await solveFresh(caseId, sc));
          }
        }

        await run(sc.solution);
        const after = await labs.check(lab.id);
        expect(after.items.filter((i) => !i.passed)).toEqual([]);
        expect(after.passed).toBe(true);
        await labs.destroy(lab.id);
        await expectNothingLeft();
      },
      120_000,
    );
  }

  it("o terminal interativo executa comandos e devolve a saída", async () => {
    const lab = await labs.start("nome-errado");
    const session = await runtime.openShell(labs.containerFor(lab.id, "web"));
    let output = "";
    session.stream.on("data", (d: Buffer) => (output += d.toString()));
    await session.resize(100, 30);
    session.stream.write("echo terminal-$((40+2))\n");
    await new Promise((r) => setTimeout(r, 1500));
    session.stream.end();
    expect(output).toContain("terminal-42");
    await labs.destroy(lab.id);
    await expectNothingLeft();
  }, 60_000);

  async function solveFresh(caseId: string, sc: Scenario): Promise<void> {
    const lab = await labs.start(caseId);
    for (const s of sc.solution) await runtime.exec(labs.containerFor(lab.id, s.node), s.run, { timeoutMs: 30_000 });
    const after = await labs.check(lab.id);
    expect(after.items.filter((i) => !i.passed)).toEqual([]);
    await labs.destroy(lab.id);
    await expectNothingLeft();
  }

  async function expectNothingLeft(): Promise<void> {
    const containers = await docker.listContainers({ all: true, filters: { label: ["homelab-sim=1"] } });
    const networks = await docker.listNetworks({ filters: { label: ["homelab-sim=1"] } });
    expect(containers).toHaveLength(0);
    expect(networks).toHaveLength(0);
  }
});
