import { z } from "zod";
import { AREAS, CheckSchema, LEVELS, NetworkSchema, NodeSchema, StepSchema, refineTopology, type LabSpec } from "./schema.js";
import { SceneSchema } from "./scene.js";

/**
 * Lição: leitura guiada, uma página por vez. Cada página é uma lista de blocos.
 * Os blocos são poucos e cobrem tudo o que uma lição precisa: texto, nota, cena animada,
 * terminal que roda sozinho, tabela, widgets interativos e prática numa máquina de verdade.
 */

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "use só letras minúsculas, números e hífen");

export const TextBlockSchema = z.object({
  type: z.literal("text"),
  /** Markdown simples: parágrafos, listas com "- " ou "1. ", `código`, **negrito** e [link](url). */
  md: z.string().min(1),
});

export const NoteBlockSchema = z.object({
  type: z.literal("note"),
  tone: z.enum(["dica", "cuidado", "na-pratica"]),
  md: z.string().min(1),
});

export const SceneBlockSchema = z.object({
  type: z.literal("scene"),
  caption: z.string().optional(),
  scene: SceneSchema,
});

export const TerminalLineSchema = z.union([
  z.object({ cmd: z.string() }).strict(),
  z.object({ out: z.string() }).strict(),
]);

export const TerminalBlockSchema = z.object({
  type: z.literal("terminal"),
  /** Nome da máquina no prompt (root@app:~#). */
  host: z.string().default("app"),
  user: z.string().default("root"),
  caption: z.string().optional(),
  lines: z.array(TerminalLineSchema).min(1),
});

export const TableBlockSchema = z
  .object({
    type: z.literal("table"),
    caption: z.string().optional(),
    head: z.array(z.string()).min(2),
    rows: z.array(z.array(z.string())).min(1),
  })
  .refine((t) => t.rows.every((r) => r.length === t.head.length), "toda linha precisa ter o mesmo número de colunas do cabeçalho");

/**
 * Prática: a pessoa roda comandos na máquina de treino da lição e o app confere na própria máquina.
 * O comando que confere (`run`) fica no servidor; o navegador recebe só a tarefa.
 */
export const TryBlockSchema = z.object({
  type: z.literal("try"),
  id: slug,
  /** O que fazer. Diga o objetivo; o comando exato pode vir numa dica. */
  task: z.string().min(1),
  node: slug,
  run: z.string().min(1),
  expect: CheckSchema.shape.expect,
  timeoutSec: CheckSchema.shape.timeoutSec,
  /** Aparece quando a conferência falha. */
  failHint: z.string().min(1),
  /** Aparece quando passa: o que a pessoa acabou de ver ou fazer. */
  done: z.string().min(1),
});
export type TryBlock = z.infer<typeof TryBlockSchema>;

export const PracticeSchema = z
  .object({
    networks: z.array(NetworkSchema).min(1),
    nodes: z.array(NodeSchema).min(1),
    setup: z.array(StepSchema).default([]),
  })
  .superRefine((p, ctx) => {
    const { nodeIds } = refineTopology(p, ctx);
    p.setup.forEach((step, i) => {
      if (!nodeIds.has(step.node)) ctx.addIssue({ code: "custom", path: ["setup", i, "node"], message: `nó inexistente: ${step.node}` });
    });
  });
export type Practice = z.infer<typeof PracticeSchema>;

export const WIDGETS = ["sub-rede", "permissoes", "mascara", "bits"] as const;
export const WidgetBlockSchema = z.object({
  type: z.literal("widget"),
  widget: z.enum(WIDGETS),
  caption: z.string().optional(),
});

export const BlockSchema = z.union([
  TextBlockSchema,
  NoteBlockSchema,
  SceneBlockSchema,
  TerminalBlockSchema,
  TableBlockSchema,
  WidgetBlockSchema,
  TryBlockSchema,
]);
export type Block = z.infer<typeof BlockSchema>;

export const PageSchema = z.object({
  title: z.string().min(1),
  blocks: z.array(BlockSchema).min(1),
});
export type Page = z.infer<typeof PageSchema>;

export const LessonSchema = z
  .object({
  id: slug,
  title: z.string().min(1),
  area: z.enum(AREAS),
  level: z.enum(LEVELS),
  minutes: z.number().int().min(3).max(60),
  /** Uma frase sobre o que a pessoa vai conseguir fazer depois. Aparece no card da trilha. */
  summary: z.string().min(1),
  /** Lições que ajudam a entender esta (aparecem como sugestão, não travam). */
  requires: z.array(slug).default([]),
  /** Máquinas de treino para os blocos "try". Sobem quando a pessoa liga a prática da lição. */
  practice: PracticeSchema.optional(),
  pages: z.array(PageSchema).min(2),
})
  .superRefine((l, ctx) => {
    const tries = l.pages.flatMap((p, pi) =>
      p.blocks.flatMap((b, bi) => (b.type === "try" ? [{ b, path: ["pages", pi, "blocks", bi] as (string | number)[] }] : [])),
    );
    if (tries.length && !l.practice) ctx.addIssue({ code: "custom", path: ["practice"], message: "há blocos try, então a lição precisa de practice" });
    const nodes = new Set(l.practice?.nodes.map((n) => n.id) ?? []);
    const ids = new Set<string>();
    for (const { b, path } of tries) {
      if (ids.has(b.id)) ctx.addIssue({ code: "custom", path: [...path, "id"], message: `try repetido: ${b.id}` });
      ids.add(b.id);
      if (l.practice && !nodes.has(b.node)) ctx.addIssue({ code: "custom", path: [...path, "node"], message: `nó inexistente na prática: ${b.node}` });
    }
  });
export type Lesson = z.infer<typeof LessonSchema>;

/** Lição como o navegador recebe: sem o setup da prática e sem os comandos que conferem. */
export type PublicTryBlock = Omit<TryBlock, "run" | "expect" | "timeoutSec">;
export type PublicBlock = Exclude<Block, TryBlock> | PublicTryBlock;
export type PublicLesson = Omit<Lesson, "practice" | "pages"> & {
  practice?: { nodes: Practice["nodes"]; networks: Practice["networks"] };
  pages: { title: string; blocks: PublicBlock[] }[];
};

export function toPublicLesson(l: Lesson): PublicLesson {
  const { practice, pages, ...rest } = l;
  return {
    ...rest,
    ...(practice ? { practice: { nodes: practice.nodes, networks: practice.networks } } : {}),
    pages: pages.map((p) => ({
      title: p.title,
      blocks: p.blocks.map((b) => {
        if (b.type !== "try") return b;
        const { run: _r, expect: _e, timeoutSec: _t, ...pub } = b;
        return pub;
      }),
    })),
  };
}

export function practiceLabId(lessonId: string): string {
  return `licao-${lessonId}`;
}

/** A prática de uma lição como lab: cada bloco try vira uma verificação. */
export function lessonToLabSpec(l: Lesson): LabSpec | undefined {
  if (!l.practice) return undefined;
  const checks = l.pages.flatMap((p) =>
    p.blocks.flatMap((b) =>
      b.type === "try"
        ? [{ id: b.id, description: b.task, node: b.node, run: b.run, expect: b.expect, failHint: b.failHint, timeoutSec: b.timeoutSec }]
        : [],
    ),
  );
  return { id: practiceLabId(l.id), networks: l.practice.networks, nodes: l.practice.nodes, setup: l.practice.setup, checks };
}

export type LessonSummary = Pick<Lesson, "id" | "title" | "area" | "level" | "minutes" | "summary" | "requires"> & {
  pageCount: number;
};

export function toLessonSummary(l: Lesson): LessonSummary {
  return {
    id: l.id,
    title: l.title,
    area: l.area,
    level: l.level,
    minutes: l.minutes,
    summary: l.summary,
    requires: l.requires,
    pageCount: l.pages.length,
  };
}

/** Exemplos do motor de cenas (galeria em #/motor). */
export const SceneExampleSchema = z.object({
  id: slug,
  title: z.string().min(1),
  about: z.string().min(1),
  scene: SceneSchema,
});
export type SceneExample = z.infer<typeof SceneExampleSchema>;
