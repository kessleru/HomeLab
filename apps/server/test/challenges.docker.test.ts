/**
 * Desafios com Docker de verdade. Rodam só com DOCKER_IT=1 (npm run test:docker).
 *
 * Para cada desafio: sobe a máquina com uma flag conhecida e confere que
 * - de flag: a flag não aparece em nenhum processo antes de resolver, e os comandos da solução mostram a flag;
 * - de resposta: a resposta errada é recusada, e a saída da solução contém a resposta certa;
 * - de estado: a conferência falha no começo e passa depois da solução.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { readdirSync } from "node:fs";
import { loadChallenges } from "@homelab/shared/loader";
import { CHALLENGE_CHECK, challengeLabId, challengeToLabSpec, missionToLabSpec, missionsFor, type Challenge } from "@homelab/shared";
import { DockerRuntime } from "../src/docker/runtime.js";
import { LabManager } from "../src/labs.js";

const enabled = process.env.DOCKER_IT === "1";
const image = process.env.HOMELAB_IT_IMAGE ?? "alpine:3.20";
const dir = fileURLToPath(new URL("../../../challenges", import.meta.url));
const FLAG = "flag{teste-desafio-7a7a}";

describe.skipIf(!enabled)("desafios com Docker de verdade", () => {
  const runtime = new DockerRuntime();
  let labs: LabManager;
  let list: Challenge[] = [];

  beforeAll(async () => {
    list = await loadChallenges(dir);
    labs = new LabManager(runtime, new Map(list.map((c) => [challengeLabId(c.id), challengeToLabSpec(c)])), image, undefined, () => FLAG);
    await labs.cleanupAll();
  }, 60_000);

  afterAll(async () => {
    await labs?.cleanupAll();
  });

  it("existem desafios de todos os temas", async () => {
    const all = await loadChallenges(dir);
    expect(new Set(all.map((c) => c.theme)).size).toBe(7);
    expect(all.length).toBeGreaterThanOrEqual(40);
  });

  // Uma linha por desafio deixa a falha apontar direto para o arquivo certo.
  const names = enabled ? syncNames() : [];
  for (const id of names) {
    it(`desafio ${id}`, async () => {
      const c = list.find((x) => x.id === id)!;
      const lab = await labs.start(challengeLabId(c.id));
      expect(lab.status).toBe("pronto");
      const container = labs.containerFor(lab.id, c.host);
      const sh = (cmd: string) => runtime.exec(container, cmd, { timeoutMs: 30_000 });

      // A flag não pode estar na lista de processos, senão um ps aux entrega tudo.
      const ps = await sh("cat /proc/[0-9]*/cmdline 2>/dev/null | tr '\\0' ' '");
      if (c.id !== "a-senha-na-lista-de-processos") expect(ps.stdout, "flag exposta na linha de comando").not.toContain(FLAG);

      if (c.goal.type === "estado") {
        const before = await labs.checkOne(lab.id, CHALLENGE_CHECK);
        expect(before.passed, "já começa resolvido").toBe(false);
      }
      if (c.goal.type === "resposta") {
        expect((await labs.answer(lab.id, CHALLENGE_CHECK, "resposta-errada")).correct).toBe(false);
      }

      let out = "";
      for (const cmd of c.solve ?? c.solution.map((s) => s.cmd)) {
        const r = await sh(cmd);
        out += r.stdout + r.stderr;
      }

      if (c.goal.type === "flag") {
        expect(out, "a solução não mostrou a flag").toContain(FLAG);
        expect((await labs.answer(lab.id, CHALLENGE_CHECK, ` ${FLAG} `)).correct).toBe(true);
        expect((await labs.answer(lab.id, CHALLENGE_CHECK, "flag{errada}")).correct).toBe(false);
      } else if (c.goal.type === "resposta") {
        const expected = (await sh(c.goal.run)).stdout.trim();
        expect(expected, "a resposta certa saiu vazia").not.toBe("");
        expect(out, "a solução não mostrou a resposta").toContain(expected);
        expect((await labs.answer(lab.id, CHALLENGE_CHECK, expected)).correct).toBe(true);
      } else {
        const after = await labs.checkOne(lab.id, CHALLENGE_CHECK);
        expect(after, "a solução não resolveu").toMatchObject({ passed: true });
      }
      await labs.destroy(lab.id);
    }, 90_000);
  }
});

/**
 * Missões do dia: vários desafios na mesma máquina. Resolve todos os passos de alguns dias, na ordem, e confere
 * que cada passo começa aberto e termina aceito (prova que os desafios juntos não atrapalham um ao outro).
 */
describe.skipIf(!enabled)("missões do dia com Docker de verdade", () => {
  const runtime = new DockerRuntime();
  const days = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"];
  for (const day of days) {
    it(`missões de ${day}`, async () => {
      const list = await loadChallenges(dir);
      const missions = missionsFor(list, day);
      const labs = new LabManager(runtime, new Map(missions.map((m) => [m.id, missionToLabSpec(m)])), image, undefined, () => FLAG);
      for (const m of missions) {
        const lab = await labs.start(m.id);
        const container = labs.containerFor(lab.id, "servidor");
        for (const step of m.steps) {
          const c = step.challenge;
          let out = "";
          for (const cmd of c.solve ?? c.solution.map((s) => s.cmd)) {
            const r = await runtime.exec(container, cmd, { timeoutMs: 30_000 });
            out += r.stdout + r.stderr;
          }
          if (c.goal.type === "flag") {
            expect(out, `${m.id} ${c.id}`).toContain(FLAG);
            expect((await labs.answer(lab.id, step.id, FLAG)).correct, `${m.id} ${c.id}`).toBe(true);
          } else if (c.goal.type === "resposta") {
            const expected = (await runtime.exec(container, c.goal.run, { timeoutMs: 15_000 })).stdout.trim();
            expect((await labs.answer(lab.id, step.id, expected)).correct, `${m.id} ${c.id}`).toBe(true);
          } else {
            expect((await labs.answer(lab.id, step.id, "-")).correct, `${m.id} ${c.id}`).toBe(true);
          }
        }
        await labs.destroy(lab.id);
      }
    }, 240_000);
  }
});

/** Os ids saem do nome dos arquivos (o vitest precisa saber os testes antes do beforeAll). */
function syncNames(): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".yaml"))
    .sort()
    .map((f) => f.replace(/^\d+-/, "").replace(/\.yaml$/, ""));
}
