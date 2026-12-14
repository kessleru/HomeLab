import { linkId, sceneStateAt, type Scene, type SceneKind, type SceneNode, type Tone } from "@homelab/shared";
import {
  Box,
  BrickWall,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cog,
  Database,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Monitor,
  Network,
  RotateCcw,
  Router,
  Server,
  User,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Inline } from "../lib/md";

const ICONS: Record<SceneKind, LucideIcon> = {
  pc: Monitor,
  servidor: Server,
  roteador: Router,
  switch: Network,
  nuvem: Cloud,
  internet: Globe,
  banco: Database,
  firewall: BrickWall,
  arquivo: FileText,
  pasta: Folder,
  processo: Cog,
  usuario: User,
  disco: HardDrive,
  caixa: Box,
};

const INK = "#111318";
const MUTED = "#6B7280";
const LINE = "#C9CDD4";
const SIGNAL = "#3B6EF5";
const OK = "#16A34A";
const FAIL = "#DC2626";
const NODE_H = 60;
const MS_PER_HOP = 760;

const toneStyle: Record<Tone, { stroke: string; fill: string; icon: string; dash?: string; opacity?: number }> = {
  normal: { stroke: INK, fill: "#fff", icon: INK },
  azul: { stroke: SIGNAL, fill: "#EEF3FF", icon: SIGNAL },
  ok: { stroke: OK, fill: "#F0FBF4", icon: OK },
  erro: { stroke: FAIL, fill: "#FEF2F2", icon: FAIL },
  apagado: { stroke: MUTED, fill: "#F6F7F9", icon: MUTED, dash: "5 5", opacity: 0.85 },
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Ponto onde a reta entre dois centros sai da caixa da peça. */
function edgePoint(from: SceneNode, to: SceneNode): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return { x: from.x, y: from.y };
  const hw = from.w / 2 + 4;
  const hh = NODE_H / 2 + 4;
  const t = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return { x: from.x + dx * t, y: from.y + dy * t };
}

interface Props {
  scene: Scene;
  caption?: string;
  /** Começa já no último passo (usado na galeria para miniaturas). */
  startAtEnd?: boolean;
}

/**
 * Desenha uma cena do motor e anda pelos passos. O pacote anda com requestAnimationFrame,
 * então dá para repetir, voltar e respeitar quem pediu menos movimento no sistema.
 */
export function SceneView({ scene, caption, startAtEnd = false }: Props) {
  const last = scene.steps.length - 1;
  const [step, setStep] = useState(startAtEnd ? last : 0);
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState(1);
  const state = useMemo(() => sceneStateAt(scene, step), [scene, step]);
  const frame = useRef<number>(0);

  // Anima o pacote do passo atual (de novo a cada "Repetir").
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    const packet = state.packet;
    if (!packet) return;
    if (prefersReducedMotion()) {
      setProgress(1);
      return;
    }
    const total = (packet.path.length - 1) * MS_PER_HOP;
    const start = performance.now() + 250;
    setProgress(0);
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / total));
      setProgress(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [state.packet, run]);

  const go = useCallback((n: number) => setStep(Math.max(0, Math.min(last, n))), [last]);

  const packetPos = useMemo(() => {
    const packet = state.packet;
    if (!packet) return undefined;
    const pts = packet.path.map((pid) => state.nodes.get(pid)!);
    const segs = pts.length - 1;
    // Num pacote que falha, ele para um pouco antes da última peça.
    const reach = packet.fail ? segs - 0.38 : segs;
    const pos = progress * reach;
    const i = Math.min(Math.floor(pos), segs - 1);
    const f = pos - i;
    // Cada trecho vai da borda de uma caixa até a borda da outra: o pacote nunca para em cima do
    // nome da máquina, e "atravessa" a caixa quando passa por ela.
    const a = edgePoint(pts[i]!, pts[i + 1]!);
    const b = edgePoint(pts[i + 1]!, pts[i]!);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, done: progress >= 1 };
  }, [state, progress]);

  const dim = (id: string) => state.focus.size > 0 && !state.focus.has(id);
  const opacityOf = (id: string, base = 1) => (state.visible.has(id) ? (dim(id) ? 0.22 : base) : 0);

  return (
    <figure className="overflow-hidden rounded-2xl bg-paper ring-1 ring-line">
      <div className="bg-bench/70">
        <svg
          viewBox={`0 0 ${scene.width} ${scene.height}`}
          className="mx-auto block h-auto w-full"
          style={{ maxHeight: 460 }}
          role="img"
          aria-label={caption ?? state.say}
          fontFamily="Inter Variable, ui-sans-serif, system-ui, sans-serif"
        >
          {scene.zones.map((z) => (
            <g key={z.id} style={{ opacity: opacityOf(z.id), transition: "opacity 320ms ease" }}>
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                rx={18}
                fill={z.tone === "azul" ? "#EEF3FF" : "#FFFFFF"}
                stroke={z.tone === "azul" ? "#B8CAFB" : "#DADDE3"}
                strokeWidth={1.5}
                strokeDasharray="6 6"
              />
              <text x={z.x + 14} y={z.y + 24} fontSize={14} fontWeight={600} fill={z.tone === "azul" ? SIGNAL : "#4B5563"}>
                {z.label}
              </text>
            </g>
          ))}

          {scene.links.map((l) => {
            const a = state.nodes.get(l.from)!;
            const b = state.nodes.get(l.to)!;
            const p1 = edgePoint(a, b);
            const p2 = edgePoint(b, a);
            const lid = linkId(l);
            return (
              <g key={lid} style={{ opacity: opacityOf(lid), transition: "opacity 320ms ease" }}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={LINE}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray={l.style === "tracejado" ? "6 6" : undefined}
                />
                {l.label && (
                  <LinkLabel
                    x={(p1.x + p2.x) / 2}
                    // Se a etiqueta não cabe no trecho de linha, ela sobe para cima da linha em vez de cobrir as caixas.
                    y={(p1.y + p2.y) / 2 - (Math.hypot(p2.x - p1.x, p2.y - p1.y) < labelWidth(l.label) + 12 ? 22 : 0)}
                    text={l.label}
                  />
                )}
              </g>
            );
          })}

          {[...state.nodes.values()].map((n) => (
            <NodeBox key={n.id} node={n} opacity={opacityOf(n.id, toneStyle[n.tone].opacity ?? 1)} />
          ))}

          {state.marks.map((m, i) => {
            const n = state.nodes.get(m.on);
            const z = scene.zones.find((zz) => zz.id === m.on);
            const x = n ? n.x : z ? z.x + z.w - 16 : 0;
            const y = n ? n.y - NODE_H / 2 - 16 : z ? z.y + 2 : 0;
            return <MarkPill key={`${step}-${i}`} x={x} y={y} text={m.text} tone={m.tone} anchorEnd={!n} />;
          })}

          {state.packet && packetPos && (
            <g>
              <circle
                cx={packetPos.x}
                cy={packetPos.y}
                r={8}
                fill={state.packet.fail && packetPos.done ? FAIL : SIGNAL}
                stroke="#fff"
                strokeWidth={3}
              />
              {state.packet.label && (
                <text
                  x={packetPos.x}
                  y={packetPos.y - 16}
                  textAnchor="middle"
                  fontSize={12.5}
                  fontWeight={700}
                  fill={INK}
                  stroke="#fff"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {state.packet.label}
                </text>
              )}
              {state.packet.fail && packetPos.done && (
                <path
                  d={`M${packetPos.x + 12} ${packetPos.y - 6}l12 12M${packetPos.x + 24} ${packetPos.y - 6}l-12 12`}
                  stroke={FAIL}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              )}
            </g>
          )}
        </svg>
      </div>

      <figcaption className="border-t border-line px-4 pb-3.5 pt-2.5">
        <div className="flex min-h-8 items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-muted">{caption}</p>
          {state.packet && (
            <IconButton label="Repetir a animação deste passo" onClick={() => setRun((r) => r + 1)}>
              <RotateCcw className="size-4" aria-hidden="true" />
            </IconButton>
          )}
          {scene.steps.length > 1 && (
            <>
              <IconButton label="Passo anterior" onClick={() => go(step - 1)} disabled={step === 0}>
                <ChevronLeft className="size-4" aria-hidden="true" />
              </IconButton>
              <span className="min-w-[3.4rem] text-center text-[12.5px] tabular-nums text-muted">
                {step + 1} de {scene.steps.length}
              </span>
              <button
                type="button"
                onClick={() => go(step + 1)}
                disabled={step === last}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-signal px-3 text-[13px] font-medium text-white transition hover:bg-signal/90 disabled:bg-line disabled:text-muted"
              >
                Próximo passo
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <p key={step} className="mt-1.5 animate-[rise_220ms_ease-out] text-[15px] leading-relaxed text-ink">
          <Inline text={state.say} />
        </p>
      </figcaption>
    </figure>
  );
}

function NodeBox({ node, opacity }: { node: SceneNode; opacity: number }) {
  const Icon = ICONS[node.kind];
  const t = toneStyle[node.tone];
  const x = node.x - node.w / 2;
  const y = node.y - NODE_H / 2;
  return (
    <g style={{ opacity, transition: "opacity 320ms ease" }}>
      <rect
        x={x}
        y={y}
        width={node.w}
        height={NODE_H}
        rx={13}
        fill={t.fill}
        stroke={t.stroke}
        strokeWidth={1.8}
        strokeDasharray={t.dash}
        style={{ transition: "fill 300ms ease, stroke 300ms ease" }}
      />
      <Icon x={x + 12} y={node.y - 11} width={22} height={22} color={t.icon} strokeWidth={1.8} aria-hidden="true" />
      <text x={x + 43} y={node.sub ? node.y - 3 : node.y + 5.5} fontSize={15} fontWeight={600} fill={INK}>
        {node.label}
      </text>
      {node.sub && (
        <text x={x + 43} y={node.y + 16} fontSize={12.5} fill={MUTED} fontFamily="JetBrains Mono Variable, ui-monospace, monospace">
          {node.sub}
        </text>
      )}
    </g>
  );
}

function labelWidth(text: string): number {
  return text.length * 7.2 + 16;
}

function LinkLabel({ x, y, text }: { x: number; y: number; text: string }) {
  const w = labelWidth(text);
  return (
    <g>
      <rect x={x - w / 2} y={y - 11} width={w} height={22} rx={11} fill="#fff" stroke="#E4E6EB" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fill={MUTED} fontFamily="JetBrains Mono Variable, ui-monospace, monospace">
        {text}
      </text>
    </g>
  );
}

function MarkPill({ x, y, text, tone, anchorEnd }: { x: number; y: number; text: string; tone: "info" | "ok" | "erro"; anchorEnd: boolean }) {
  const w = text.length * 7.4 + 20;
  const left = anchorEnd ? x - w : x - w / 2;
  const fill = tone === "ok" ? OK : tone === "erro" ? FAIL : INK;
  return (
    <g className="animate-[pop_240ms_ease-out]" style={{ transformOrigin: `${x}px ${y}px` }}>
      <rect x={left} y={y - 12} width={w} height={24} rx={12} fill={fill} />
      <text x={left + w / 2} y={y + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="#fff">
        {text}
      </text>
    </g>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 place-items-center rounded-full text-ink ring-1 ring-line transition hover:bg-bench disabled:text-line"
    >
      {children}
    </button>
  );
}
