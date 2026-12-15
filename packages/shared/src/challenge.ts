import { z } from "zod";
import type { LabSpec } from "./schema.js";

/**
 * Desafios de Linux no estilo capture the flag: uma máquina, uma missão curta e uma flag para achar.
 * A flag muda a cada vez que a máquina sobe: o setup recebe o texto {{FLAG}} trocado pela flag da vez.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use letras minúsculas, números e hífen");

export const CHALLENGE_THEMES = ["procurar", "ler", "editar", "permissoes", "processos", "rede", "scripts"] as const;
export type ChallengeTheme = (typeof CHALLENGE_THEMES)[number];

export const challengeThemeName: Record<ChallengeTheme, string> = {
  procurar: "Andar e procurar",
  ler: "Ler e filtrar",
  editar: "Editar arquivos",
  permissoes: "Usuários e permissões",
  processos: "Processos",
  rede: "Rede e web",
  scripts: "Pipes e scripts",
};

export const ChallengeSchema = z
  .object({
    id: slug,
    title: z.string().min(1),
    theme: z.enum(CHALLENGE_THEMES),
    /** 1 fácil, 2 médio, 3 difícil. */
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    /** Comandos que o desafio treina (aparecem como etiquetas). */
    commands: z.array(z.string().min(1)).min(1).max(5),
    /** Nome da máquina: vira o hostname e aparece no prompt. */
    host: slug,
    /** A missão, em markdown. */
    story: z.string().min(1),
    /** Dicas, da mais leve à mais direta. A pessoa abre uma por vez. */
    hints: z.array(z.string().min(1)).min(1).max(4),
    /** Editor que o desafio pede: mostra a cola dele ao lado do terminal. */
    editor: z.enum(["nano", "vi"]).optional(),
    /** Prepara a máquina. {{FLAG}} é trocado pela flag da vez. Nunca vai para o navegador. */
    setup: z
      .array(z.object({ run: z.string().min(1), detach: z.boolean().optional() }))
      .min(1),
    /**
     * Como o desafio termina:
     * - flag: a pessoa acha a flag na máquina e cola;
     * - resposta: a pessoa digita uma resposta, comparada com a saída de `run` na máquina;
     * - estado: a pessoa muda algo na máquina e clica em conferir; `run` sai com 0 quando está certo.
     */
    goal: z.discriminatedUnion("type", [
      z.object({ type: z.literal("flag") }),
      z.object({ type: z.literal("resposta"), run: z.string().min(1), label: z.string().min(1) }),
      z.object({ type: z.literal("estado"), run: z.string().min(1), failHint: z.string().min(1) }),
    ]),
    /** "Como resolver": aparece depois de resolver ou quando a pessoa pede. */
    solution: z.array(z.object({ cmd: z.string().min(1), what: z.string().min(1) })).min(1),
    /** Comandos que o teste roda para resolver. Sem isso, o teste roda os da solução. */
    solve: z.array(z.string().min(1)).optional(),
    /** O que levar daqui: aparece depois de resolver. */
    takeaway: z.string().min(1),
  })
  .superRefine((c, ctx) => {
    const usesFlag = c.setup.some((s) => s.run.includes("{{FLAG}}"));
    if (c.goal.type === "flag" && !usesFlag) {
      ctx.addIssue({ code: "custom", path: ["setup"], message: "desafio de flag precisa esconder {{FLAG}} no setup" });
    }
    if (c.editor && !c.solve) {
      ctx.addIssue({ code: "custom", path: ["solve"], message: "desafio com editor precisa de solve (o teste não abre editor)" });
    }
  });
export type Challenge = z.infer<typeof ChallengeSchema>;

export type PublicChallenge = Omit<Challenge, "setup" | "goal" | "solve"> & {
  goal: { type: Challenge["goal"]["type"]; label?: string };
};

export function toPublicChallenge(c: Challenge): PublicChallenge {
  const { setup: _s, goal, solve: _v, ...rest } = c;
  return { ...rest, goal: { type: goal.type, ...(goal.type === "resposta" ? { label: goal.label } : {}) } };
}

export function challengeLabId(id: string): string {
  return `desafio-${id}`;
}

/** Id do check que confere um desafio de estado ou calcula a resposta certa. */
export const CHALLENGE_CHECK = "resolvido";

/** O desafio como lab: uma máquina numa rede só. */
export function challengeToLabSpec(c: Challenge): LabSpec {
  const checks =
    c.goal.type === "flag"
      ? [{ id: CHALLENGE_CHECK, description: "flag", node: c.host, run: "true", expect: { exitCode: 0 }, timeoutSec: 10 }]
      : [
          {
            id: CHALLENGE_CHECK,
            description: c.title,
            node: c.host,
            run: c.goal.run,
            expect: { exitCode: 0 },
            timeoutSec: 15,
            ...(c.goal.type === "estado" ? { failHint: c.goal.failHint } : {}),
          },
        ];
  return {
    id: challengeLabId(c.id),
    networks: [{ id: "rede", label: "Rede", subnet: "10.60.1.0/24" }],
    nodes: [
      {
        id: c.host,
        label: c.host,
        kind: "servidor",
        interfaces: [{ network: "rede", ip: "10.60.1.10" }],
        position: { x: 0, y: 0 },
      },
    ],
    setup: c.setup.map((s) => ({ node: c.host, run: s.run, ...(s.detach ? { detach: true } : {}) })),
    checks,
    flag: true,
    answer: c.goal.type === "resposta",
  };
}

const WORDS = [
  "abacaxi", "bigorna", "cacto", "dado", "esquilo", "farol", "girafa", "hamster", "iglu", "jabuti", "kiwi",
  "lontra", "mochila", "ninja", "ornitorrinco", "pastel", "quindim", "rabanete", "sabia", "tucano", "urubu",
  "vulcao", "xicara", "zebra", "pinguim", "coxinha", "tapioca", "capivara", "jaca", "pamonha",
];

/** Flag nova a cada subida: duas palavras e um número, fácil de ler e impossível de chutar. */
export function newFlag(random: () => number = Math.random): string {
  const w = () => WORDS[Math.floor(random() * WORDS.length)]!;
  const n = Math.floor(random() * 0xffff).toString(16).padStart(4, "0");
  return `flag{${w()}-${w()}-${n}}`;
}

/** Compara o que a pessoa digitou: espaços nas pontas não contam. */
export function sameAnswer(typed: string, expected: string): boolean {
  return typed.trim() === expected.trim() && expected.trim() !== "";
}

/** Dia do ano em que o desafio do dia é escolhido (data local, no formato 2026-12-14). */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Desafio do dia: uma ordem embaralhada fixa, percorrida um por dia. Todos os desafios passam antes de
 * algum repetir, e o mesmo dia dá o mesmo desafio para todo mundo.
 */
export function dailyChallenge<T extends { id: string }>(list: T[], key: string = dayKey()): T | undefined {
  if (!list.length) return undefined;
  const sorted = [...list].sort((a, b) => a.id.localeCompare(b.id));
  let seed = 20261214;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = sorted.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [sorted[i], sorted[j]] = [sorted[j]!, sorted[i]!];
  }
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return sorted[((day % sorted.length) + sorted.length) % sorted.length];
}
