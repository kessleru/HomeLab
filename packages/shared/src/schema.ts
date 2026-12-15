import { z } from "zod";

/** Identificadores usados em nomes de container e rede: minúsculas, números e hífen. */
const slug = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,30}$/, "use minúsculas, números e hífen (até 31 caracteres)");

const ipv4 = z
  .string()
  .regex(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/, "IPv4 inválido")
  .refine((ip) => ip.split(".").every((p) => Number(p) <= 255), "octeto acima de 255");

const cidr = z
  .string()
  .regex(/^(\d{1,3}\.){3}\d{1,3}\/(\d|[12]\d|3[0-2])$/, "CIDR inválido (ex.: 10.10.1.0/24)");

export const LEVELS = ["iniciante", "intermediario", "avancado"] as const;
/** consertar: algo quebrou, investigue. construir: monte algo do zero, item por item. */
export const KINDS = ["consertar", "construir"] as const;
export const AREAS = ["linux", "redes", "web", "nuvem", "deploy", "arquitetura"] as const;
export const NODE_KINDS = ["pc", "servidor", "roteador", "nuvem", "banco"] as const;

export const NetworkSchema = z.object({
  id: slug,
  label: z.string().min(1),
  subnet: cidr,
  /** Onde desenhar a rede. Sem isso, ela fica embaixo das máquinas, no meio delas. */
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

export const InterfaceSchema = z.object({
  network: slug,
  ip: ipv4,
});

export const NodeSchema = z.object({
  id: slug,
  label: z.string().min(1),
  kind: z.enum(NODE_KINDS),
  /** Imagem Docker. Sem valor, usa a imagem padrão do app (homelab-sim/node). */
  image: z.string().optional(),
  interfaces: z.array(InterfaceSchema).min(1),
  /** Posição no canvas, em pixels. */
  position: z.object({ x: z.number(), y: z.number() }),
  /** Discos em memória com tamanho limitado, ex.: { "/var/log": "32m" }. */
  tmpfs: z.record(z.string(), z.string()).optional(),
  /** Ativa o encaminhamento de pacotes (roteador). */
  forwarding: z.boolean().optional(),
});

export const StepSchema = z.object({
  node: slug,
  run: z.string().min(1),
  /** Roda em segundo plano (processos que ficam vivos durante o caso). */
  detach: z.boolean().optional(),
});

export const CheckSchema = z.object({
  id: slug,
  /** O que este item verifica, em linguagem simples. */
  description: z.string().min(1),
  node: slug,
  run: z.string().min(1),
  expect: z
    .object({
      exitCode: z.number().int().default(0),
      stdoutIncludes: z.string().optional(),
    })
    .default({}),
  /** Mensagem mostrada quando o item falha (sem entregar a resposta). */
  failHint: z.string().optional(),
  timeoutSec: z.number().positive().max(60).default(10),
});

export const HintSchema = z.object({
  /** metodo: como pensar; onde: onde olhar; comando: o comando em si. */
  layer: z.enum(["metodo", "onde", "comando"]),
  text: z.string().min(1),
});

export const SourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
});

export const ConceptSchema = z.object({
  title: z.string().min(1),
  /** Até ~5 linhas em linguagem simples. */
  body: z.string().min(1),
  /** Para ir além: aprofunda o conceito para quem quiser. */
  more: z.string().optional(),
  links: z.array(SourceSchema).default([]),
});

/** Um comando útil para o caso, explicado em linguagem simples (flags incluídas). */
export const ToolSchema = z.object({
  cmd: z.string().min(1),
  what: z.string().min(1),
});

/** Tentativa comum que parece resolver, mas não resolve (mostrada depois de resolver). */
export const MistakeSchema = z.object({
  attempt: z.string().min(1),
  why: z.string().min(1),
});

/** O caminho de um pedido pela rede, animado nos cabos do canvas. */
export const FlowSchema = z.object({
  /** O que viaja, ex.: "Pedido HTTP para padaria.local". */
  label: z.string().min(1),
  from: slug,
  to: slug,
  /** Nó ou rede onde o pedido para enquanto o problema existe. */
  stopsAt: slug,
  /** Por que para. Só aparece depois de resolver (não entrega a resposta antes). */
  reason: z.string().min(1),
  /** O que acontece quando tudo funciona, ex.: "200 OK: página entregue". */
  success: z.string().min(1),
});

type Topology = { networks: Network[]; nodes: LabNode[] };

/** Regras de topologia que valem para caso, prática de lição e montador: ids, IPs, sub-redes. */
export function refineTopology(c: Topology, ctx: z.RefinementCtx): { networkIds: Set<string>; nodeIds: Set<string> } {
  const networkIds = new Set(c.networks.map((n) => n.id));
  const nodeIds = new Set<string>();
  const usedIps = new Set<string>();

  if (networkIds.size !== c.networks.length) {
    ctx.addIssue({ code: "custom", message: "há redes com o mesmo id", path: ["networks"] });
  }

  c.nodes.forEach((node, i) => {
    if (nodeIds.has(node.id)) {
      ctx.addIssue({ code: "custom", message: `nó repetido: ${node.id}`, path: ["nodes", i, "id"] });
    }
    nodeIds.add(node.id);
    node.interfaces.forEach((iface, j) => {
      const net = c.networks.find((n) => n.id === iface.network);
      if (!net) {
        ctx.addIssue({
          code: "custom",
          message: `rede inexistente: ${iface.network}`,
          path: ["nodes", i, "interfaces", j, "network"],
        });
        return;
      }
      if (!ipInSubnet(iface.ip, net.subnet)) {
        ctx.addIssue({
          code: "custom",
          message: `${iface.ip} fora da sub-rede ${net.subnet}`,
          path: ["nodes", i, "interfaces", j, "ip"],
        });
      }
      if (iface.ip === gatewayFor(net.subnet)) {
        ctx.addIssue({
          code: "custom",
          message: `${iface.ip} é reservado para o Docker nesta sub-rede`,
          path: ["nodes", i, "interfaces", j, "ip"],
        });
      }
      if (usedIps.has(iface.ip)) {
        ctx.addIssue({ code: "custom", message: `IP repetido: ${iface.ip}`, path: ["nodes", i, "interfaces", j, "ip"] });
      }
      usedIps.add(iface.ip);
    });
  });

  return { networkIds, nodeIds };
}

export const CaseSchema = z
  .object({
    id: slug,
    title: z.string().min(1),
    level: z.enum(LEVELS),
    area: z.enum(AREAS),
    kind: z.enum(KINDS).default("consertar"),
  /** Lições para fazer antes do lab (ids de lessons/*.yaml). */
  learn: z.array(z.string()).default([]),
    minutes: z.number().int().positive(),
    /** Verdadeiro quando é um problema comum, não um incidente famoso. */
    classic: z.boolean().default(false),
    inspiredBy: z
      .object({ incident: z.string(), year: z.number().int(), sources: z.array(SourceSchema).min(1) })
      .optional(),
    /** Ilustração desenhada para o caso (id de um desenho do app). */
    illustration: z.string().optional(),
    /** Foto da cena do caso, em apps/web/public/casos/<id>.webp. O alt descreve a cena para quem usa leitor de tela. */
    photo: z.object({ alt: z.string().min(20) }).optional(),
    story: z.string().min(1),
    objective: z.string().min(1),
    flow: FlowSchema.optional(),
    /** Pergunta para a pessoa registrar um palpite antes de investigar. */
    predict: z.string().min(1),
    toolbox: z.array(ToolSchema).min(1),
    /** Passo a passo do que estava acontecendo, mostrado depois de resolver. */
    explanation: z.array(z.string().min(1)).min(2),
    mistakes: z.array(MistakeSchema).default([]),
    concept: ConceptSchema,
    networks: z.array(NetworkSchema).min(1),
    nodes: z.array(NodeSchema).min(1),
    setup: z.array(StepSchema).default([]),
    hints: z.array(HintSchema).min(1),
    checks: z.array(CheckSchema).min(1),
    postmortem: z.object({
      questions: z.array(z.string()).min(1),
      whatTheyDid: z.string().optional(),
    }),
  })
  .superRefine((c, ctx) => {
    const { networkIds, nodeIds } = refineTopology(c, ctx);

    const refs: Array<[string, string, (string | number)[]]> = [
      ...c.setup.map((s, i): [string, string, (string | number)[]] => [s.node, "setup", ["setup", i, "node"]]),
      ...c.checks.map((k, i): [string, string, (string | number)[]] => [k.node, "checks", ["checks", i, "node"]]),
    ];
    if (c.flow) {
      for (const key of ["from", "to"] as const) {
        if (!nodeIds.has(c.flow[key])) {
          ctx.addIssue({ code: "custom", message: `flow.${key} usa um nó inexistente: ${c.flow[key]}`, path: ["flow", key] });
        }
      }
      if (!nodeIds.has(c.flow.stopsAt) && !networkIds.has(c.flow.stopsAt)) {
        ctx.addIssue({ code: "custom", message: `flow.stopsAt não é nó nem rede: ${c.flow.stopsAt}`, path: ["flow", "stopsAt"] });
      }
    }

    for (const [node, where, path] of refs) {
      if (!nodeIds.has(node)) {
        ctx.addIssue({ code: "custom", message: `${where} usa um nó inexistente: ${node}`, path });
      }
    }
  });

export type Network = z.infer<typeof NetworkSchema>;
export type LabNode = z.infer<typeof NodeSchema>;
export type Step = z.infer<typeof StepSchema>;
export type Check = z.infer<typeof CheckSchema>;
export type Hint = z.infer<typeof HintSchema>;
export type Case = z.infer<typeof CaseSchema>;
export type Kind = (typeof KINDS)[number];
export type Level = (typeof LEVELS)[number];
export type Area = (typeof AREAS)[number];
export type NodeKind = (typeof NODE_KINDS)[number];

/** Resumo enviado para a lista de casos (sem setup nem checks, para não entregar a resposta). */
export type CaseSummary = Pick<
  Case,
  "id" | "title" | "level" | "area" | "kind" | "minutes" | "classic" | "inspiredBy" | "story" | "illustration" | "learn"
>;

/**
 * O que o app mostra durante o caso. Ficam no servidor: comandos de setup e de verificação,
 * e tudo que entrega a resposta (explicação, erros comuns, o que fizeram, o porquê do fluxo),
 * que só chega no navegador quando a verificação passa (Debrief).
 */
export type PublicCase = Omit<Case, "setup" | "checks" | "explanation" | "mistakes" | "postmortem" | "flow"> & {
  checks: Array<Pick<Check, "id" | "description">>;
  postmortem: { questions: string[] };
  flow?: Omit<z.infer<typeof FlowSchema>, "reason">;
};

/** O que o app revela depois que a pessoa resolve o caso. */
export interface Debrief {
  explanation: string[];
  mistakes: Array<z.infer<typeof MistakeSchema>>;
  whatTheyDid?: string;
  flowReason?: string;
}

export function toDebrief(c: Case): Debrief {
  return {
    explanation: c.explanation,
    mistakes: c.mistakes,
    ...(c.postmortem.whatTheyDid ? { whatTheyDid: c.postmortem.whatTheyDid } : {}),
    ...(c.flow ? { flowReason: c.flow.reason } : {}),
  };
}

export function toSummary(c: Case): CaseSummary {
  const { id, title, level, area, kind, minutes, classic, inspiredBy, story, illustration, learn } = c;
  return { id, title, level, area, kind, minutes, classic, inspiredBy, story, illustration, learn };
}

export function toPublic(c: Case): PublicCase {
  const { setup: _setup, checks, explanation: _e, mistakes: _m, postmortem, flow, ...rest } = c;
  return {
    ...rest,
    checks: checks.map(({ id, description }) => ({ id, description })),
    postmortem: { questions: postmortem.questions },
    ...(flow ? { flow: { label: flow.label, from: flow.from, to: flow.to, stopsAt: flow.stopsAt, success: flow.success } } : {}),
  };
}

// ---------- utilitários de IP ----------

export function ipToInt(ip: string): number {
  return ip.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

export function intToIp(n: number): string {
  return [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join(".");
}

export function ipInSubnet(ip: string, subnet: string): boolean {
  const [base, bitsStr] = subnet.split("/");
  const bits = Number(bitsStr);
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipToInt(ip) & mask) === (ipToInt(base ?? "0.0.0.0") & mask);
}

/**
 * Gateway que o Docker usa na sub-rede: o último endereço utilizável.
 * Fica fora do caminho dos IPs dos casos (que costumam usar .1 para o roteador).
 */
export function gatewayFor(subnet: string): string {
  const [base, bitsStr] = subnet.split("/");
  const bits = Number(bitsStr);
  const size = 2 ** (32 - bits);
  const network = ipToInt(base ?? "0.0.0.0") & ((~0 << (32 - bits)) >>> 0);
  return intToIp(network + size - 2);
}

/**
 * O que o motor de labs precisa para subir e conferir. Caso, prática de lição e montador viram isto.
 * `debrief` só existe para casos: é o que aparece quando tudo passa.
 */
export type LabSpec = Pick<Case, "id" | "networks" | "nodes" | "setup" | "checks"> & {
  debrief?: () => Debrief;
  /**
   * Desafio: cada passo termina com uma flag (o setup esconde {{FLAG:id}}, trocado por uma flag nova a cada
   * subida), uma resposta (o check de mesmo id escreve a resposta certa) ou um estado (o check sai com 0).
   */
  steps?: { id: string; type: "flag" | "resposta" | "estado" }[];
};

export function caseToLabSpec(c: Case): LabSpec {
  return { id: c.id, networks: c.networks, nodes: c.nodes, setup: c.setup, checks: c.checks, debrief: () => toDebrief(c) };
}
