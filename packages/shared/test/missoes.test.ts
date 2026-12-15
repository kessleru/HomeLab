import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadChallenges } from "../src/loader.js";
import { challengeClaims, missionsFor } from "../src/mission.js";

const dir = fileURLToPath(new URL("../../../challenges", import.meta.url));

describe("missões do dia", () => {
  it("todo dia tem três missões do tamanho certo, sem passo repetido nem briga por porta", async () => {
    const list = await loadChallenges(dir);
    const start = Date.UTC(2026, 11, 1);
    for (let i = 0; i < 120; i++) {
      const d = new Date(start + i * 86_400_000);
      const day = d.toISOString().slice(0, 10);
      const ms = missionsFor(list, day);
      expect(ms.map((m) => m.level)).toEqual([1, 2, 3]);
      for (const m of ms) {
        expect(m.steps.length, `${day} nível ${m.level}`).toBe(m.level === 1 ? 3 : 4);
        expect(new Set(m.steps.map((s) => s.challenge.id)).size).toBe(m.steps.length);
        expect(m.steps.every((s) => s.challenge.level === m.level)).toBe(true);
        const claims = m.steps.flatMap((s) => challengeClaims(s.challenge));
        expect(new Set(claims).size, `${day} nível ${m.level}`).toBe(claims.length);
      }
    }
  });

  it("o mesmo dia dá as mesmas missões, e dias seguidos dão missões diferentes", async () => {
    const list = await loadChallenges(dir);
    const ids = (day: string) => missionsFor(list, day).map((m) => m.steps.map((s) => s.challenge.id).join(","));
    expect(ids("2026-12-14")).toEqual(ids("2026-12-14"));
    expect(ids("2026-12-14")).not.toEqual(ids("2026-12-15"));
  });
});
