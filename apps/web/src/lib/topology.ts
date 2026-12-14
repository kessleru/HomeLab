import type { PublicCase } from "@homelab/shared";

export interface DeviceData {
  label: string;
  kind: PublicCase["nodes"][number]["kind"];
  ports: Array<{ name: string; ip: string; network: string }>;
  [key: string]: unknown;
}

export interface NetworkData {
  label: string;
  subnet: string;
  [key: string]: unknown;
}

export interface FlowNode<T> {
  id: string;
  type: "device" | "network";
  position: { x: number; y: number };
  data: T;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  /** "net" sai por baixo da máquina; "net-up" sai por cima, quando a rede está desenhada acima dela. */
  sourceHandle?: "net" | "net-up";
  targetHandle?: "top" | "bottom";
}

const NETWORK_OFFSET_Y = 190;

/** Um salto da animação: percorre um cabo, no sentido do cabo ou ao contrário. */
export interface Hop {
  edgeId: string;
  reverse: boolean;
  /** Peça onde o pacote chega ao fim do salto ("net:lan" para redes). */
  arrive: string;
}

/**
 * Caminho mais curto de uma máquina a outra, passando pelas redes.
 * Devolve os saltos cabo a cabo, prontos para animar.
 */
export function routeBetween(c: PublicCase, from: string, to: string): Hop[] {
  const neighbors = new Map<string, Array<{ next: string; edgeId: string; reverse: boolean }>>();
  const link = (a: string, b: string, edgeId: string, reverse: boolean) => {
    if (!neighbors.has(a)) neighbors.set(a, []);
    neighbors.get(a)!.push({ next: b, edgeId, reverse });
  };
  for (const n of c.nodes) {
    n.interfaces.forEach((i, idx) => {
      const edgeId = `${n.id}:eth${idx}`;
      link(n.id, `net:${i.network}`, edgeId, false);
      link(`net:${i.network}`, n.id, edgeId, true);
    });
  }

  const prev = new Map<string, { from: string; hop: Hop }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const nb of neighbors.get(cur) ?? []) {
      if (seen.has(nb.next)) continue;
      seen.add(nb.next);
      prev.set(nb.next, { from: cur, hop: { edgeId: nb.edgeId, reverse: nb.reverse, arrive: nb.next } });
      queue.push(nb.next);
    }
  }
  if (!seen.has(to)) return [];
  const hops: Hop[] = [];
  for (let cur = to; cur !== from; ) {
    const p = prev.get(cur)!;
    hops.unshift(p.hop);
    cur = p.from;
  }
  return hops;
}

/**
 * Converte o caso em nós e cabos para o canvas.
 * Cada rede vira um "switch" abaixo das máquinas que liga; cada interface vira um cabo.
 */
export function buildTopology(c: PublicCase): {
  nodes: Array<FlowNode<DeviceData> | FlowNode<NetworkData>>;
  edges: FlowEdge[];
} {
  const devices: Array<FlowNode<DeviceData>> = c.nodes.map((n) => ({
    id: n.id,
    type: "device",
    position: n.position,
    data: {
      label: n.label,
      kind: n.kind,
      ports: n.interfaces.map((i, idx) => ({ name: `eth${idx}`, ip: i.ip, network: i.network })),
    },
  }));

  const networks: Array<FlowNode<NetworkData>> = c.networks.map((net) => {
    const members = c.nodes.filter((n) => n.interfaces.some((i) => i.network === net.id));
    const xs = members.map((m) => m.position.x);
    const ys = members.map((m) => m.position.y);
    const x = net.position?.x ?? (xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0);
    const y = net.position?.y ?? (ys.length ? Math.max(...ys) + NETWORK_OFFSET_Y : NETWORK_OFFSET_Y);
    return { id: `net:${net.id}`, type: "network", position: { x, y }, data: { label: net.label, subnet: net.subnet } };
  });

  const netY = new Map(networks.map((n) => [n.id, n.position.y]));
  const edges: FlowEdge[] = c.nodes.flatMap((n) =>
    n.interfaces.map((i, idx) => {
      // Rede acima da máquina: o cabo sai por cima dela e chega por baixo da rede, sem dar a volta no cartão.
      const above = (netY.get(`net:${i.network}`) ?? Infinity) < n.position.y;
      return {
        id: `${n.id}:eth${idx}`,
        source: n.id,
        target: `net:${i.network}`,
        label: `eth${idx}`,
        sourceHandle: above ? "net-up" : "net",
        targetHandle: above ? "bottom" : "top",
      };
    }),
  );

  return { nodes: [...devices, ...networks], edges };
}
