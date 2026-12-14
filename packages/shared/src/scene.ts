import { z } from "zod";

/**
 * Motor de cenas: um desenho animado descrito só com dados.
 *
 * Uma cena tem peças (máquinas, arquivos, processos...), ligações entre elas, áreas (redes, máquinas)
 * e uma lista de passos. Cada passo tem uma legenda e pode mostrar ou esconder peças, destacar algumas,
 * mandar um pacote por um caminho, colocar etiquetas e trocar o texto de uma peça.
 * O estado de qualquer passo sai de `sceneStateAt`, uma função pura (fácil de testar e de prever).
 */

const id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]*$/, "use só letras minúsculas, números e hífen (ex.: web-1)");

export const SCENE_KINDS = [
  "pc",
  "servidor",
  "roteador",
  "switch",
  "nuvem",
  "internet",
  "banco",
  "firewall",
  "arquivo",
  "pasta",
  "processo",
  "usuario",
  "disco",
  "caixa",
] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

export const TONES = ["normal", "azul", "ok", "erro", "apagado"] as const;
export type Tone = (typeof TONES)[number];

export const SceneNodeSchema = z.object({
  id,
  kind: z.enum(SCENE_KINDS),
  label: z.string().min(1),
  /** Segunda linha em fonte mono: IP, caminho, permissão... */
  sub: z.string().optional(),
  /** Centro da peça, em pixels da cena. */
  x: z.number(),
  y: z.number(),
  w: z.number().min(60).max(400).default(132),
  tone: z.enum(TONES).default("normal"),
});
export type SceneNode = z.infer<typeof SceneNodeSchema>;

export const SceneLinkSchema = z.object({
  id: id.optional(),
  from: id,
  to: id,
  label: z.string().optional(),
  style: z.enum(["solido", "tracejado"]).default("solido"),
});
export type SceneLink = z.infer<typeof SceneLinkSchema>;

export const SceneZoneSchema = z.object({
  id,
  label: z.string().min(1),
  /** Canto superior esquerdo, largura e altura. */
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
  tone: z.enum(["normal", "azul"]).default("normal"),
});
export type SceneZone = z.infer<typeof SceneZoneSchema>;

export const SceneMarkSchema = z.object({
  on: id,
  text: z.string().min(1),
  tone: z.enum(["info", "ok", "erro"]).default("info"),
});
export type SceneMark = z.infer<typeof SceneMarkSchema>;

export const ScenePacketSchema = z.object({
  /** Peças por onde o pacote passa, em ordem. Duas seguidas precisam estar ligadas. */
  path: z.array(id).min(2),
  label: z.string().optional(),
  /** O pacote não chega: para na última peça do caminho com um X. */
  fail: z.boolean().default(false),
});
export type ScenePacket = z.infer<typeof ScenePacketSchema>;

export const SceneSetSchema = z.object({
  id,
  label: z.string().optional(),
  sub: z.string().optional(),
  tone: z.enum(TONES).optional(),
});

export const SceneStepSchema = z.object({
  /** Legenda do passo. Aceita `código` e **negrito**. */
  say: z.string().min(1),
  show: z.array(id).default([]),
  hide: z.array(id).default([]),
  /** Só estas peças ficam em evidência; o resto fica apagado neste passo. */
  focus: z.array(id).default([]),
  packet: ScenePacketSchema.optional(),
  marks: z.array(SceneMarkSchema).default([]),
  /** Muda texto ou tom de uma peça a partir deste passo. */
  set: z.array(SceneSetSchema).default([]),
});
export type SceneStep = z.infer<typeof SceneStepSchema>;

export const SceneSchema = z
  .object({
    width: z.number().min(320).max(1200).default(640),
    height: z.number().min(160).max(800).default(300),
    nodes: z.array(SceneNodeSchema).min(1),
    links: z.array(SceneLinkSchema).default([]),
    zones: z.array(SceneZoneSchema).default([]),
    /** Peças que só aparecem quando algum passo manda mostrar. */
    hidden: z.array(id).default([]),
    steps: z.array(SceneStepSchema).min(1),
  })
  .superRefine((scene, ctx) => {
    const ids = new Set<string>();
    const add = (value: string, path: (string | number)[]) => {
      if (ids.has(value)) ctx.addIssue({ code: "custom", path, message: `id repetido: ${value}` });
      ids.add(value);
    };
    scene.nodes.forEach((n, i) => add(n.id, ["nodes", i, "id"]));
    scene.zones.forEach((z, i) => add(z.id, ["zones", i, "id"]));
    const nodeIds = new Set(scene.nodes.map((n) => n.id));
    scene.links.forEach((l, i) => {
      for (const end of ["from", "to"] as const) {
        if (!nodeIds.has(l[end])) ctx.addIssue({ code: "custom", path: ["links", i, end], message: `peça desconhecida: ${l[end]}` });
      }
      add(linkId(l), ["links", i, "id"]);
    });
    const known = (ref: string, path: (string | number)[]) => {
      if (!ids.has(ref)) ctx.addIssue({ code: "custom", path, message: `id desconhecido: ${ref}` });
    };
    scene.hidden.forEach((h, i) => known(h, ["hidden", i]));
    const linked = new Set(scene.links.flatMap((l) => [`${l.from}>${l.to}`, `${l.to}>${l.from}`]));
    scene.steps.forEach((step, si) => {
      for (const key of ["show", "hide", "focus"] as const) step[key].forEach((ref, i) => known(ref, ["steps", si, key, i]));
      step.marks.forEach((m, i) => known(m.on, ["steps", si, "marks", i, "on"]));
      step.set.forEach((s, i) => {
        if (!nodeIds.has(s.id)) ctx.addIssue({ code: "custom", path: ["steps", si, "set", i, "id"], message: `peça desconhecida: ${s.id}` });
      });
      if (step.packet) {
        const path = step.packet.path;
        path.forEach((ref, i) => {
          if (!nodeIds.has(ref)) ctx.addIssue({ code: "custom", path: ["steps", si, "packet", "path", i], message: `peça desconhecida: ${ref}` });
        });
        for (let i = 1; i < path.length; i++) {
          if (!linked.has(`${path[i - 1]}>${path[i]}`)) {
            ctx.addIssue({
              code: "custom",
              path: ["steps", si, "packet", "path", i],
              message: `não há ligação entre ${path[i - 1]} e ${path[i]}; o pacote só anda por ligações`,
            });
          }
        }
      }
    });
  });
export type Scene = z.infer<typeof SceneSchema>;

export function linkId(l: Pick<SceneLink, "id" | "from" | "to">): string {
  return l.id ?? `${l.from}--${l.to}`;
}

export interface SceneState {
  visible: Set<string>;
  /** Vazio quando nada está em foco (tudo normal). */
  focus: Set<string>;
  marks: SceneMark[];
  packet?: ScenePacket;
  nodes: Map<string, SceneNode>;
  say: string;
}

/** Estado da cena depois de aplicar os passos 0..index. Mostrar, esconder e `set` acumulam; o resto vale só no passo. */
export function sceneStateAt(scene: Scene, index: number): SceneState {
  const i = Math.max(0, Math.min(index, scene.steps.length - 1));
  const all = [...scene.nodes.map((n) => n.id), ...scene.zones.map((z) => z.id), ...scene.links.map(linkId)];
  const visible = new Set(all.filter((x) => !scene.hidden.includes(x)));
  const nodes = new Map(scene.nodes.map((n) => [n.id, { ...n }]));
  for (let s = 0; s <= i; s++) {
    const step = scene.steps[s]!;
    step.show.forEach((x) => visible.add(x));
    step.hide.forEach((x) => visible.delete(x));
    for (const change of step.set) {
      const n = nodes.get(change.id)!;
      nodes.set(change.id, {
        ...n,
        ...(change.label !== undefined ? { label: change.label } : {}),
        ...(change.sub !== undefined ? { sub: change.sub } : {}),
        ...(change.tone !== undefined ? { tone: change.tone } : {}),
      });
    }
  }
  // Ligação só aparece se as duas pontas aparecem.
  for (const l of scene.links) {
    if (!visible.has(l.from) || !visible.has(l.to)) visible.delete(linkId(l));
  }
  const step = scene.steps[i]!;
  // O pacote e as etiquetas tornam visível o que usam, para não animar no vazio.
  step.packet?.path.forEach((p) => visible.add(p));
  step.marks.forEach((m) => visible.add(m.on));
  return {
    visible,
    focus: new Set(step.focus),
    marks: step.marks,
    ...(step.packet ? { packet: step.packet } : {}),
    nodes,
    say: step.say,
  };
}
