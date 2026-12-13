/**
 * Desenhos próprios do app (traço preto, fundo branco, um único azul de destaque),
 * no mesmo estilo da logo. Cada caso aponta para um deles pelo campo `illustration`.
 */
import type { ReactElement, SVGProps } from "react";

const INK = "#111318";
const BENCH = "#F6F7F9";
const LINE = "#E4E6EB";
const SIGNAL = "#3B6EF5";
const MUTED = "#9AA3B2";

type Props = SVGProps<SVGSVGElement> & { title?: string };

function Frame({ children, title, ...rest }: Props & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      stroke={INK}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...rest}
    >
      {title && <title>{title}</title>}
      <rect x="0" y="0" width="320" height="200" rx="20" fill={BENCH} stroke="none" />
      {children}
    </svg>
  );
}

/** Fachada de padaria com toldo e uma janela de navegador esperando para sempre. */
export function Padaria(p: Props) {
  const scallops = Array.from({ length: 8 }, (_, i) => 62 + i * 22);
  return (
    <Frame {...p}>
      <path d="M40 176h240" stroke={LINE} strokeWidth={6} />
      {/* prédio */}
      <rect x="52" y="58" width="176" height="118" rx="6" fill="#fff" />
      <rect x="70" y="30" width="140" height="28" rx="8" fill="#fff" />
      <path d="M96 44h88" strokeWidth={3} />
      <circle cx="88" cy="44" r="4" fill={INK} stroke="none" />
      <circle cx="192" cy="44" r="4" fill={INK} stroke="none" />
      {/* toldo listrado */}
      <path d="M46 62h188l-6 22H52z" fill="#fff" />
      {scallops.map((x, i) => (
        <path key={x} d={`M${x - 11} 84a11 9 0 0 0 22 0`} fill={i % 2 ? BENCH : "#fff"} />
      ))}
      {scallops.map((x, i) => (i % 2 ? <path key={`s${x}`} d={`M${x - 11} 62l-2 22h22l2-22z`} fill={BENCH} stroke="none" /> : null))}
      <path d="M46 62h188l-6 22H52z" />
      {/* vitrine com pães */}
      <rect x="66" y="104" width="92" height="56" rx="6" fill={BENCH} />
      <path d="M78 146c6-10 30-14 46-8" strokeWidth={6} stroke="#C9A27E" />
      <path d="M78 146c6-10 30-14 46-8" />
      <ellipse cx="138" cy="140" rx="12" ry="9" fill="#E8C9A6" />
      <path d="M132 136l4 3M138 134l4 3" />
      {/* porta */}
      <rect x="174" y="100" width="38" height="76" rx="5" fill="#fff" />
      <circle cx="204" cy="140" r="2.5" fill={INK} stroke="none" />
      {/* janela do navegador carregando */}
      <g transform="translate(196 92)">
        <rect x="0" y="0" width="104" height="72" rx="10" fill="#fff" />
        <path d="M0 18h104" />
        <circle cx="12" cy="9" r="2.5" fill={LINE} stroke="none" />
        <circle cx="21" cy="9" r="2.5" fill={LINE} stroke="none" />
        <circle cx="52" cy="45" r="13" stroke={LINE} strokeWidth={4} />
        <path d="M52 32a13 13 0 0 1 13 13" stroke={SIGNAL} strokeWidth={4}>
          <animateTransform attributeName="transform" type="rotate" from="0 52 45" to="360 52 45" dur="1.4s" repeatCount="indefinite" />
        </path>
      </g>
    </Frame>
  );
}

/** Disco lotado: medidor no máximo e folhas de log transbordando. */
export function Disco(p: Props) {
  return (
    <Frame {...p}>
      {/* gabinete */}
      <rect x="48" y="40" width="120" height="132" rx="12" fill="#fff" />
      {[62, 96, 130].map((y) => (
        <g key={y}>
          <rect x="62" y={y} width="92" height="26" rx="6" fill={BENCH} />
          <circle cx="140" cy={y + 13} r="3" fill={y === 62 ? SIGNAL : MUTED} stroke="none" />
          <path d={`M72 ${y + 13}h40`} stroke={MUTED} />
        </g>
      ))}
      {/* medidor */}
      <rect x="188" y="40" width="22" height="132" rx="11" fill="#fff" />
      <rect x="192" y="44" width="14" height="124" rx="7" fill={SIGNAL} stroke="none" />
      <path d="M182 46h-6M182 106h-6M182 166h-6" stroke={MUTED} />
      {/* folhas de log caindo */}
      {[
        [232, 62, -8],
        [246, 96, 10],
        [228, 128, -4],
        [252, 150, 14],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x! + 16} ${y! + 20})`}>
          <rect x={x} y={y} width="32" height="40" rx="4" fill="#fff" />
          <path d={`M${x! + 7} ${y! + 12}h18M${x! + 7} ${y! + 20}h18M${x! + 7} ${y! + 28}h11`} stroke={MUTED} strokeWidth={1.6} />
        </g>
      ))}
      <path d="M222 44l8-8M232 52l10-6" stroke={MUTED} />
    </Frame>
  );
}

/** Placa de rua: o caminho antigo ainda aponta para um lado, o novo para o outro. */
export function Placa(p: Props) {
  return (
    <Frame {...p}>
      <path d="M60 176h200" stroke={LINE} strokeWidth={6} />
      <rect x="154" y="44" width="12" height="132" rx="4" fill="#fff" />
      {/* placa antiga (ainda no /etc/hosts) */}
      <path d="M56 58h100l18 16-18 16H56z" fill="#fff" strokeDasharray="5 5" />
      <path d="M74 74h58" stroke={MUTED} strokeWidth={5} />
      {/* placa nova */}
      <path d="M264 100H164l-18 16 18 16h100z" fill="#fff" />
      <path d="M184 116h58" stroke={SIGNAL} strokeWidth={5} />
      {/* computador perdido */}
      <rect x="40" y="128" width="58" height="38" rx="6" fill="#fff" />
      <path d="M58 172h22M69 166v6" />
      <path d="M62 141l14 12M76 141l-14 12" stroke={MUTED} />
    </Frame>
  );
}

/** Arquivo de configuração que dobrou e passou da linha do limite. */
export function Config(p: Props) {
  const lines = (x: number, y: number, n: number) =>
    Array.from({ length: n }, (_, i) => <path key={i} d={`M${x} ${y + i * 10}h34`} stroke={MUTED} strokeWidth={1.6} />);
  return (
    <Frame {...p}>
      {/* arquivo normal */}
      <path d="M52 84h52l14 14v74H52z" fill="#fff" />
      <path d="M104 84v14h14" />
      {lines(62, 110, 6)}
      {/* seta */}
      <path d="M134 128h30M156 120l8 8-8 8" />
      {/* arquivo dobrado */}
      <path d="M180 28h52l14 14v130h-66z" fill="#fff" />
      <path d="M232 28v14h14" />
      {lines(190, 54, 12)}
      {/* limite */}
      <path d="M168 76h104" stroke={SIGNAL} strokeWidth={2.6} strokeDasharray="7 6" />
      <circle cx="272" cy="76" r="5" fill={SIGNAL} stroke="none" />
      <path d="M258 46l14 14M272 46l-14 14" stroke={INK} strokeWidth={3} />
    </Frame>
  );
}

/** Desenho genérico: duas máquinas e um cabo. */
export function Generico(p: Props) {
  return (
    <Frame {...p}>
      <rect x="56" y="72" width="76" height="56" rx="10" fill="#fff" />
      <rect x="188" y="72" width="76" height="56" rx="10" fill="#fff" />
      <path d="M132 100h56" stroke={MUTED} />
      <circle cx="160" cy="100" r="5" fill={SIGNAL} stroke="none" />
    </Frame>
  );
}

const byId: Record<string, (p: Props) => ReactElement> = {
  padaria: Padaria,
  disco: Disco,
  placa: Placa,
  config: Config,
};

export function CaseIllustration({ id, ...rest }: Props & { id?: string }) {
  const Comp = (id && byId[id]) || Generico;
  return <Comp {...rest} />;
}
