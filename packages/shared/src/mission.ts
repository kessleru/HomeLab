import type { LabSpec } from "./schema.js";
import {
  CHALLENGE_CHECK,
  CHALLENGE_THEMES,
  challengeLabId,
  dayKey,
  toPublicChallenge,
  type Challenge,
  type PublicChallenge,
} from "./challenge.js";

/**
 * Missões do dia: todo dia, uma missão por nível. Cada missão junta alguns desafios do mesmo nível numa máquina
 * só, e cada desafio vira um passo com a sua flag (ou resposta, ou estado para conferir).
 */

export const MISSION_LEVELS = [1, 2, 3] as const;
export type MissionLevel = (typeof MISSION_LEVELS)[number];
export const missionLevelName: Record<MissionLevel, string> = { 1: "Iniciante", 2: "Intermediário", 3: "Avançado" };
const MISSION_SIZE: Record<MissionLevel, number> = { 1: 3, 2: 4, 3: 4 };
export const MISSION_HOST = "servidor";

export interface Mission {
  /** missao-2026-12-14-1 */
  id: string;
  day: string;
  level: MissionLevel;
  steps: { id: string; challenge: Challenge }[];
}

export type PublicMission = Omit<Mission, "steps"> & { host: string; steps: { id: string; challenge: PublicChallenge }[] };

export function missionLabId(day: string, level: MissionLevel): string {
  return `missao-${day}-${level}`;
}

/** Um desafio como passo de uma máquina: o {{FLAG}} do setup vira o marcador do passo. */
function stepParts(c: Challenge, stepId: string, node: string): Pick<LabSpec, "setup" | "checks" | "steps"> {
  const setup = c.setup.map((s) => ({ node, run: s.run.replaceAll("{{FLAG}}", `{{FLAG:${stepId}}}`), ...(s.detach ? { detach: true } : {}) }));
  const checks =
    c.goal.type === "flag"
      ? []
      : [
          {
            id: stepId,
            description: c.title,
            node,
            run: c.goal.run,
            expect: { exitCode: 0, stdoutIncludes: undefined },
            timeoutSec: 15,
            ...(c.goal.type === "estado" ? { failHint: c.goal.failHint } : {}),
          },
        ];
  return { setup, checks, steps: [{ id: stepId, type: c.goal.type }] };
}

function machine(id: string, host: string, parts: Pick<LabSpec, "setup" | "checks" | "steps">[]): LabSpec {
  const checks = parts.flatMap((p) => p.checks);
  return {
    id,
    networks: [{ id: "rede", label: "Rede", subnet: "10.60.1.0/24" }],
    nodes: [{ id: host, label: host, kind: "servidor", interfaces: [{ network: "rede", ip: "10.60.1.10" }], position: { x: 0, y: 0 } }],
    setup: parts.flatMap((p) => p.setup),
    checks: checks.length
      ? checks
      : [{ id: "ligada", description: "máquina ligada", node: host, run: "true", expect: { exitCode: 0, stdoutIncludes: undefined }, timeoutSec: 5 }],
    steps: parts.flatMap((p) => p.steps ?? []),
  };
}

/** Um desafio sozinho numa máquina (o teste que resolve cada um usa isto). */
export function challengeToLabSpec(c: Challenge): LabSpec {
  return machine(challengeLabId(c.id), c.host, [stepParts(c, CHALLENGE_CHECK, c.host)]);
}

/** Portas e arquivos que dois desafios não podem dividir na mesma máquina. */
export function challengeClaims(c: Challenge): string[] {
  const text = c.setup.map((s) => s.run).join("\n");
  const ports = [...text.matchAll(/(?:mini-web|-p)\s+(\d+)/g)].map((m) => `porta:${m[1]}`);
  return [...new Set([...ports, ...(text.includes("/etc/hosts") ? ["hosts"] : [])])];
}

function seeded(seed: number): () => number {
  let x = seed % 2147483647 || 1;
  return () => {
    x = (x * 48271) % 2147483647;
    return x / 2147483647;
  };
}

/**
 * As missões de um dia. A escolha depende só da data, então todo mundo recebe as mesmas missões no mesmo dia.
 * Dentro de uma missão os passos são de temas diferentes sempre que der, e nunca brigam por porta ou arquivo.
 */
export function missionsFor(list: Challenge[], day: string = dayKey()): Mission[] {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return MISSION_LEVELS.map((level) => {
    const pool = list.filter((c) => c.level === level).sort((a, b) => a.id.localeCompare(b.id));
    const rand = seeded(n * 7919 + level * 104729);
    for (let k = 0; k < 5; k++) rand();
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    const picked: Challenge[] = [];
    const used = new Set<string>();
    const themes = new Set<string>();
    for (const differentTheme of [true, false]) {
      for (const c of shuffled) {
        if (picked.length >= MISSION_SIZE[level] || picked.includes(c)) continue;
        if (differentTheme && themes.has(c.theme)) continue;
        const cl = challengeClaims(c);
        if (cl.some((x) => used.has(x))) continue;
        picked.push(c);
        cl.forEach((x) => used.add(x));
        themes.add(c.theme);
      }
    }
    picked.sort((a, b) => CHALLENGE_THEMES.indexOf(a.theme) - CHALLENGE_THEMES.indexOf(b.theme));
    return { id: missionLabId(day, level), day, level, steps: picked.map((c, i) => ({ id: `p${i + 1}`, challenge: c })) };
  });
}

export function missionToLabSpec(m: Mission): LabSpec {
  return machine(m.id, MISSION_HOST, m.steps.map((s) => stepParts(s.challenge, s.id, MISSION_HOST)));
}

export function toPublicMission(m: Mission): PublicMission {
  return { ...m, host: MISSION_HOST, steps: m.steps.map((s) => ({ id: s.id, challenge: toPublicChallenge(s.challenge) })) };
}
