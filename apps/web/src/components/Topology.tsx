import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  Handle,
  NodeResizer,
  Panel,
  Position,
  ReactFlow,
  getBezierPath,
  useNodesState,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Cloud, Database, Monitor, Router, ScanSearch, Server, TerminalSquare, X } from "lucide-react";
import type { PublicCase } from "@homelab/shared";
import { buildTopology, type DeviceData, type NetworkData } from "../lib/topology";
import { XTerm } from "./XTerm";
import type { LiveDot } from "../lib/useLiveTraffic";

// Em cima, espaço fixo para a barra de ferramentas (que fica sobre o canvas): sem isso, a máquina mais alta
// do desenho nascia escondida atrás dos botões.
const FIT_PADDING = { top: "84px", bottom: 0.2, x: 0.25 } as const;
const FIT_PADDING_TERMINALS = { top: "76px", bottom: 0.08, x: 0.1 } as const;

const kindIcon = { pc: Monitor, servidor: Server, roteador: Router, nuvem: Cloud, banco: Database } as const;

/** Marca que o fluxo animado deixa numa peça: onde o pacote está, onde parou, onde chegou. */
export interface FlowMark {
  state: "aqui" | "parou" | "chegou";
  message?: string;
}

export interface PacketState {
  edgeId: string;
  reverse: boolean;
  key: string;
  color: string;
  durationMs: number;
}

type DeviceNodeData = DeviceData & {
  live: boolean;
  hasTerminal: boolean;
  mark?: FlowMark;
  inspecting?: boolean;
  onInspect?: (nodeId: string) => void;
};
type NetworkNodeData = NetworkData & { mark?: FlowMark };
type TerminalNodeData = {
  labId: string;
  nodeId: string;
  label: string;
  ip: string;
  onClose: (id: string) => void;
  onFocus: (id: string) => void;
};

type DeviceNodeType = Node<DeviceNodeData, "device">;
type NetworkNodeType = Node<NetworkNodeData, "network">;
type TerminalNodeType = Node<TerminalNodeData, "terminal">;

export const TERMINAL_W = 520;
export const TERMINAL_H = 320;
const ORIGIN: [number, number] = [0.5, 0];

function MarkBadge({ mark }: { mark: FlowMark }) {
  const tone = mark.state === "parou" ? "bg-fail" : mark.state === "chegou" ? "bg-ok" : "bg-signal";
  return (
    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-max max-w-[260px] -translate-x-1/2 animate-[rise_200ms_ease-out]">
      <div className={`rounded-xl px-3 py-1.5 text-center text-[12px] font-medium leading-snug text-white shadow-lg ${tone}`}>
        {mark.message ?? (mark.state === "parou" ? "O pedido parou aqui" : "Chegou")}
      </div>
    </div>
  );
}

function ringFor(mark: FlowMark | undefined, active: boolean, selected: boolean): string {
  if (mark?.state === "parou") return "ring-2 ring-fail";
  if (mark?.state === "chegou") return "ring-2 ring-ok";
  if (mark?.state === "aqui" || active) return "ring-2 ring-signal";
  return selected ? "ring-1 ring-ink/40" : "ring-1 ring-line";
}

const DeviceNode = memo(function DeviceNode({ id, data, selected }: NodeProps<DeviceNodeType>) {
  const Icon = kindIcon[data.kind];
  return (
    <div
      // Largura pelo conteúdo (o nome nunca é cortado); depois de redimensionar, ocupa o tamanho escolhido.
      className={`relative h-full w-full min-w-[200px] rounded-device bg-paper shadow-device transition-[box-shadow] duration-200 ${ringFor(data.mark, data.hasTerminal, selected)} ${
        data.live ? "cursor-pointer" : ""
      }`}
    >
      <NodeResizer isVisible={selected} minWidth={200} minHeight={110} color="#3B6EF5" />
      {data.mark?.state === "aqui" && (
        <span className="pointer-events-none absolute -inset-1 animate-[pulse-ring_650ms_ease-out_forwards] rounded-[18px] ring-4 ring-signal/40" />
      )}
      {data.mark && data.mark.state !== "aqui" && <MarkBadge mark={data.mark} />}
      <Handle type="source" position={Position.Bottom} id="net" />
      <Handle type="source" position={Position.Top} id="net-up" />
      <Handle type="source" position={Position.Bottom} id="term" />
      <div className="flex items-center gap-2.5 px-3.5 pt-3">
        <span className="grid size-8 place-items-center rounded-[10px] bg-bench ring-1 ring-line">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="flex-1 whitespace-nowrap text-[14px] font-medium">{data.label}</span>
        <span className={`size-2 rounded-full ${data.live ? "bg-ok" : "bg-line"}`} title={data.live ? "Ligada" : "Desligada"} />
      </div>
      <ul className="mt-2.5 space-y-1 px-3.5 pb-3">
        {data.ports.map((p) => (
          <li key={p.name} className="flex items-baseline gap-2 font-mono text-[11.5px] text-muted">
            <span className="w-8">{p.name}</span>
            <span className="text-ink/80">{p.ip}</span>
          </li>
        ))}
      </ul>
      <div className={`flex items-center gap-1.5 border-t border-line px-3.5 py-2 text-[12px] ${data.live ? "text-ink" : "text-muted"}`}>
        <TerminalSquare className="size-3.5" aria-hidden="true" />
        {data.live ? (data.hasTerminal ? "Terminal aberto" : "Abrir terminal") : "Suba o lab para usar"}
        {data.live && data.onInspect && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data.onInspect!(id);
            }}
            className={`nodrag ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-bench ${data.inspecting ? "text-signal" : "text-muted"}`}
            title="Ver o estado real desta máquina: IPs, rotas, portas, firewall, processos e disco"
          >
            <ScanSearch className="size-3.5" aria-hidden="true" />
            Raio-X
          </button>
        )}
      </div>
    </div>
  );
});

const NetworkNode = memo(function NetworkNode({ data }: NodeProps<NetworkNodeType>) {
  return (
    <div className={`relative flex min-w-[168px] flex-col items-center rounded-full bg-paper px-4 py-1.5 transition-[box-shadow] ${ringFor(data.mark, false, false)}`}>
      {data.mark?.state === "aqui" && (
        <span className="pointer-events-none absolute -inset-1 animate-[pulse-ring_650ms_ease-out_forwards] rounded-full ring-4 ring-signal/40" />
      )}
      {data.mark && data.mark.state !== "aqui" && <MarkBadge mark={data.mark} />}
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="target" position={Position.Bottom} id="bottom" />
      <span className="text-[12.5px] font-medium">{data.label}</span>
      <span className="font-mono text-[11px] text-muted">{data.subnet}</span>
    </div>
  );
});

const TerminalNode = memo(function TerminalNode({ data, selected, width, height }: NodeProps<TerminalNodeType>) {
  return (
    <div
      onMouseDownCapture={() => data.onFocus(data.nodeId)}
      className="flex animate-[rise_220ms_ease-out] flex-col overflow-hidden rounded-panel bg-ink shadow-terminal ring-1 ring-black/40"
      // Antes da primeira medição o React Flow passa 0; aí vale o tamanho padrão.
      style={{ width: width || TERMINAL_W, height: height || TERMINAL_H }}
    >
      <NodeResizer isVisible={selected} minWidth={380} minHeight={220} color="#3B6EF5" />
      <Handle type="target" position={Position.Top} />
      <div className="term-drag flex h-9 shrink-0 cursor-grab items-center gap-2 border-b border-white/10 px-3 active:cursor-grabbing">
        <span className="size-2 rounded-full bg-ok" />
        <span className="text-[12.5px] font-medium text-white">{data.label}</span>
        <span className="font-mono text-[11px] text-white/45">{data.ip}</span>
        <button
          type="button"
          onClick={() => data.onClose(data.nodeId)}
          className="nodrag ml-auto rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white"
          aria-label={`Fechar terminal de ${data.label}`}
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="nodrag nowheel nopan min-h-0 flex-1 cursor-text">
        <XTerm labId={data.labId} nodeId={data.nodeId} />
      </div>
    </div>
  );
});

/** Pacote capturado de verdade correndo pelo cabo; espera `delayMs` antes de sair. */
function LiveDotView({ dot, path }: { dot: LiveDot; path: string }) {
  const anim = useRef<SVGAnimateMotionElement>(null);
  const [shown, setShown] = useState(dot.delayMs === 0);
  useEffect(() => {
    const t = setTimeout(() => {
      setShown(true);
      anim.current?.beginElement();
    }, dot.delayMs);
    return () => clearTimeout(t);
  }, [dot.delayMs]);
  return (
    <circle r={4.5} fill={dot.color} stroke="#fff" strokeWidth={1.5} cx={0} cy={0} opacity={shown ? 1 : 0}>
      <animateMotion
        ref={anim}
        begin="indefinite"
        dur={`${dot.durationMs}ms`}
        fill="freeze"
        path={path}
        keyPoints={dot.reverse ? "1;0" : "0;1"}
        keyTimes="0;1"
        calcMode="linear"
      />
    </circle>
  );
}

/** Cabo de rede: curva neutra; quando o fluxo passa por ele, um pacote corre por cima. */
function CableEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, label }: EdgeProps) {
  const [path, lx, ly] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const d = data as { packet?: PacketState; live?: boolean; dots?: LiveDot[] } | undefined;
  const anim = useRef<SVGAnimateMotionElement>(null);

  useEffect(() => {
    anim.current?.beginElement();
  }, [d?.packet?.key]);

  return (
    <>
      <BaseEdge id={id} path={path} style={{ stroke: d?.live ? "#9AA3B2" : "#CFD3DA", strokeWidth: 2 }} />
      {label && (
        <text x={lx} y={ly} dy={-6} textAnchor="middle" fill="#6B7280" fontSize={10.5} fontFamily="JetBrains Mono Variable, monospace">
          {label}
        </text>
      )}
      {d?.dots?.map((dot) => <LiveDotView key={dot.key} dot={dot} path={path} />)}
      {d?.packet && (
        <circle key={d.packet.key} r={6} fill={d.packet.color} stroke="#fff" strokeWidth={2} cx={0} cy={0}>
          <animateMotion
            ref={anim}
            begin="indefinite"
            dur={`${d.packet.durationMs}ms`}
            fill="freeze"
            path={path}
            keyPoints={d.packet.reverse ? "1;0" : "0;1"}
            keyTimes="0;1"
            calcMode="linear"
          />
        </circle>
      )}
    </>
  );
}

/** Fio tracejado do terminal até a máquina dele. */
function WireEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }: EdgeProps) {
  const [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  return <BaseEdge id={id} path={path} style={{ stroke: "#3B6EF5", strokeWidth: 1.8, strokeDasharray: "6 6", opacity: 0.6 }} />;
}

const nodeTypes = { device: DeviceNode, network: NetworkNode, terminal: TerminalNode };
const edgeTypes = { cable: CableEdge, wire: WireEdge };

export interface TopologyProps {
  caseDef: PublicCase;
  live: boolean;
  labId: string | null;
  /** Máquinas com terminal aberto no canvas (vazio no modo mosaico). */
  canvasTerminals: string[];
  /** Máquinas com terminal aberto em qualquer modo (para o destaque azul). */
  openTerminals: string[];
  focusTerminal: string | null;
  marks: Record<string, FlowMark>;
  packet: PacketState | null;
  /** Máquina com o Raio-X aberto. */
  inspecting?: string | null;
  onInspectNode?: (nodeId: string) => void;
  /** Pacotes capturados de verdade, por cabo. */
  liveDots?: Record<string, LiveDot[]>;
  onOpenNode: (nodeId: string) => void;
  onCloseTerminal: (nodeId: string) => void;
  onFocusTerminal: (nodeId: string) => void;
  toolbar?: React.ReactNode;
  overlay?: React.ReactNode;
}

export function Topology(props: TopologyProps) {
  const { caseDef, live, labId, canvasTerminals, openTerminals, focusTerminal, marks, packet, liveDots } = props;
  const { onOpenNode, onCloseTerminal, onFocusTerminal, inspecting, onInspectNode } = props;
  const base = useMemo(() => buildTopology(caseDef), [caseDef]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    base.nodes.map((n) => ({ ...n, origin: ORIGIN, selectable: n.type === "device" }) as Node),
  );
  const flow = useReactFlow();

  // Atualiza as peças e as janelas de terminal sem perder o que a pessoa arrastou.
  useLayoutEffect(() => {
    setNodes((current) => {
      const byId = new Map(current.map((n) => [n.id, n]));
      const pieces = base.nodes.map((n) => {
        const prev = byId.get(n.id) ?? ({ ...n, origin: ORIGIN, selectable: n.type === "device" } as Node);
        const extra =
          n.type === "device"
            ? { live, hasTerminal: openTerminals.includes(n.id), mark: marks[n.id], inspecting: inspecting === n.id, onInspect: onInspectNode }
            : { mark: marks[n.id] };
        return { ...prev, data: { ...n.data, ...extra } } as Node;
      });
      const bottom = Math.max(...base.nodes.map((n) => n.position.y)) + 110;
      const deviceXs = base.nodes.filter((n) => n.type === "device").map((n) => n.position.x);
      const center = (Math.min(...deviceXs) + Math.max(...deviceXs)) / 2;
      const rowWidth = canvasTerminals.length * (TERMINAL_W + 40) - 40;
      // Janela nova vai à direita da última já aberta, para nunca cair em cima de outra.
      let nextX: number | undefined;
      for (const t of current) {
        if (t.type !== "terminal" || !canvasTerminals.includes(t.id.slice(5))) continue;
        const w = t.width || TERMINAL_W;
        const right = t.position.x + w / 2 + 40 + TERMINAL_W / 2;
        nextX = nextX === undefined ? right : Math.max(nextX, right);
      }
      const terms: Node[] = labId
        ? canvasTerminals.map((nodeId, i) => {
            const id = `term:${nodeId}`;
            const prev = byId.get(id);
            const device = caseDef.nodes.find((d) => d.id === nodeId)!;
            const x = prev ? prev.position.x : (nextX ?? center - rowWidth / 2 + TERMINAL_W / 2 + i * (TERMINAL_W + 40));
            if (!prev && nextX !== undefined) nextX += TERMINAL_W + 40;
            const fresh: Node = {
              id,
              type: "terminal",
              origin: ORIGIN,
              position: { x, y: bottom },
              dragHandle: ".term-drag",
              // Selecionável para mostrar as alças de redimensionar.
              selectable: true,
              data: {},
            };
            return {
              ...(prev ?? fresh),
              zIndex: focusTerminal === nodeId ? 20 : 10,
              data: {
                labId,
                nodeId,
                label: device.label,
                ip: device.interfaces[0]?.ip ?? "",
                onClose: onCloseTerminal,
                onFocus: onFocusTerminal,
              },
            } as Node;
          })
        : [];
      return [...pieces, ...terms];
    });
  }, [base, live, labId, canvasTerminals, openTerminals, focusTerminal, marks, caseDef, onCloseTerminal, onFocusTerminal, setNodes, inspecting, onInspectNode]);

  // Ao abrir terminais, a câmera desliza para mostrar a rede e as janelas.
  const terminalCount = useRef(0);
  useEffect(() => {
    const grew = canvasTerminals.length > terminalCount.current;
    terminalCount.current = canvasTerminals.length;
    if (!grew) return;
    const t = setTimeout(() => void flow.fitView({ padding: FIT_PADDING_TERMINALS, duration: 450, maxZoom: 1 }), 80);
    return () => clearTimeout(t);
  }, [canvasTerminals, flow]);

  const edges: Edge[] = useMemo(() => {
    const cables: Edge[] = base.edges.map((e) => ({
      ...e,
      type: "cable",
      sourceHandle: e.sourceHandle ?? "net",
      targetHandle: e.targetHandle ?? "top",
      data: { live, packet: packet?.edgeId === e.id ? packet : undefined, dots: liveDots?.[e.id] },
    }));
    const wires: Edge[] = labId
      ? canvasTerminals.map((nodeId) => ({
          id: `wire:${nodeId}`,
          source: nodeId,
          sourceHandle: "term",
          target: `term:${nodeId}`,
          type: "wire",
        }))
      : [];
    return [...cables, ...wires];
  }, [base, live, packet, liveDots, canvasTerminals, labId]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      fitViewOptions={{ padding: FIT_PADDING, maxZoom: 1 }}
      minZoom={0.25}
      maxZoom={1.6}
      proOptions={{ hideAttribution: true }}
      nodesConnectable={false}
      deleteKeyCode={null}
      onNodeClick={(_e, node) => {
        if (node.type === "device" && live) onOpenNode(node.id);
      }}
      aria-label="Topologia do lab"
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="#cfd3da" />
      <Controls showInteractive={false} position="bottom-left" />
      {props.toolbar && <Panel position="top-right">{props.toolbar}</Panel>}
      {props.overlay && <Panel position="top-left">{props.overlay}</Panel>}
    </ReactFlow>
  );
}
