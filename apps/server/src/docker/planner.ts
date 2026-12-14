import { gatewayFor, type LabSpec } from "@homelab/shared";

export const LABEL_APP = "homelab-sim";
export const LABEL_LAB = "homelab-sim.lab";
export const LABEL_NODE = "homelab-sim.node";

export interface NetworkPlan {
  name: string;
  networkId: string;
  subnet: string;
  gateway: string;
  labels: Record<string, string>;
}

export interface Attachment {
  network: string;
  ip: string;
}

export interface ContainerPlan {
  name: string;
  nodeId: string;
  hostname: string;
  image: string;
  labels: Record<string, string>;
  primary: Attachment;
  extra: Attachment[];
  sysctls: Record<string, string>;
  tmpfs: Record<string, string>;
}

export interface LabPlan {
  labId: string;
  caseId: string;
  networks: NetworkPlan[];
  containers: ContainerPlan[];
}

export function networkName(labId: string, networkId: string): string {
  return `hls-${labId}-${networkId}`;
}

export function containerName(labId: string, nodeId: string): string {
  return `hls-${labId}-${nodeId}`;
}

/** "16m" vira "size=16m" (formato que o Docker espera); opções completas passam direto. */
export function tmpfsOptions(tmpfs: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tmpfs).map(([path, value]) => [path, value.includes("=") ? value : `size=${value}`]),
  );
}

/** Transforma um caso num plano de redes e containers. Função pura: fácil de testar. */
export function planLab(c: Pick<LabSpec, "id" | "networks" | "nodes">, labId: string, defaultImage: string): LabPlan {
  const base = { [LABEL_APP]: "1", [LABEL_LAB]: labId, "homelab-sim.case": c.id };

  const networks: NetworkPlan[] = c.networks.map((n) => ({
    name: networkName(labId, n.id),
    networkId: n.id,
    subnet: n.subnet,
    gateway: gatewayFor(n.subnet),
    labels: { ...base },
  }));

  const containers: ContainerPlan[] = c.nodes.map((node) => {
    const [first, ...rest] = node.interfaces.map((i) => ({
      network: networkName(labId, i.network),
      ip: i.ip,
    }));
    if (!first) throw new Error(`nó ${node.id} sem interface`);
    return {
      name: containerName(labId, node.id),
      nodeId: node.id,
      hostname: node.id,
      image: node.image ?? defaultImage,
      labels: { ...base, [LABEL_NODE]: node.id },
      primary: first,
      extra: rest,
      sysctls: node.forwarding ? ({ "net.ipv4.ip_forward": "1" } as Record<string, string>) : {},
      tmpfs: tmpfsOptions(node.tmpfs ?? {}),
    };
  });

  return { labId, caseId: c.id, networks, containers };
}
