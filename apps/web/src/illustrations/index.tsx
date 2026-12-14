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

const ARROW_COLORS = { ink: INK, signal: SIGNAL, muted: MUTED } as const;
type ArrowColor = keyof typeof ARROW_COLORS;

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
      <defs>
        {(Object.keys(ARROW_COLORS) as ArrowColor[]).map((k) => (
          <marker
            key={k}
            id={`hls-seta-${k}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M1.5 1.5L8 5l-6.5 3.5" fill="none" stroke={ARROW_COLORS[k]} strokeWidth="1.8" strokeDasharray="none" />
          </marker>
        ))}
      </defs>
      <rect x="0" y="0" width="320" height="200" fill={BENCH} stroke="none" />
      {children}
    </svg>
  );
}

/** Linha com ponta de seta no fim. A ponta é um marcador, então acompanha qualquer curva. */
function Arrow({ d, color = "ink", dashed = false, width = 2.2 }: { d: string; color?: ArrowColor; dashed?: boolean; width?: number }) {
  return (
    <path
      d={d}
      stroke={ARROW_COLORS[color]}
      strokeWidth={width}
      strokeDasharray={dashed ? "5 5" : undefined}
      markerEnd={`url(#hls-seta-${color})`}
    />
  );
}

/** Fachada de padaria com toldo e uma janela de navegador esperando para sempre. */
export function Padaria(p: Props) {
  const scallops = Array.from({ length: 8 }, (_, i) => 62 + i * 22);
  return (
    <Frame {...p}>
      <path d="M28 176h264" stroke={LINE} strokeWidth={6} />
      <g transform="translate(-22 0)">
      {/* prédio */}
      <rect x="52" y="58" width="176" height="118" rx="6" fill="#fff" />
      <rect x="70" y="30" width="140" height="28" rx="8" fill="#fff" />
      <path d="M96 44h88" strokeWidth={3} />
      <circle cx="88" cy="44" r="4" fill={INK} stroke="none" />
      <circle cx="192" cy="44" r="4" fill={INK} stroke="none" />
      {/* toldo listrado */}
      <path d="M46 62h188l-6 22H52z" fill="#fff" />
      {scallops.map((x, i) => (
        <path key={x} d={`M${x - 11} 84a11 9 0 0 0 22 0`} fill={i % 2 ? LINE : "#fff"} />
      ))}
      {scallops.map((x, i) => (i % 2 ? <path key={`s${x}`} d={`M${x - 11} 62l-2 22h22l2-22z`} fill={LINE} stroke="none" /> : null))}
      <path d="M46 62h188l-6 22H52z" />
      {/* vitrine com pães */}
      <rect x="66" y="104" width="92" height="56" rx="6" fill={BENCH} />
      {/* baguete e pão redondo */}
      <g transform="rotate(-10 100 138)">
        <rect x="74" y="131" width="54" height="14" rx="7" fill="#E8C9A6" />
        <path d="M87 134l4 8M98 134l4 8M109 134l4 8" stroke="#B8875A" strokeWidth={1.8} />
      </g>
      <path d="M126 152a14 12 0 0 1 28 0z" fill="#E8C9A6" />
      <path d="M134 144l4 3M141 142l4 3" stroke="#B8875A" strokeWidth={1.8} />
      {/* porta */}
      <rect x="174" y="100" width="38" height="76" rx="5" fill="#fff" />
      <circle cx="204" cy="140" r="2.5" fill={INK} stroke="none" />
      </g>
      {/* janela do navegador carregando */}
      <g transform="translate(212 74)">
        <rect x="0" y="0" width="96" height="72" rx="10" fill="#fff" />
        <path d="M0 18h96" />
        <circle cx="12" cy="9" r="2.5" fill={LINE} stroke="none" />
        <circle cx="21" cy="9" r="2.5" fill={LINE} stroke="none" />
        <circle cx="48" cy="45" r="13" stroke={LINE} strokeWidth={4} />
        <path d="M48 32a13 13 0 0 1 13 13" stroke={SIGNAL} strokeWidth={4}>
          <animateTransform attributeName="transform" type="rotate" from="0 48 45" to="360 48 45" dur="1.4s" repeatCount="indefinite" />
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
      <path d="M56 58h100l18 16-18 16H56z" fill={BENCH} stroke={MUTED} />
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
      <Arrow d="M132 128h30" />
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

/** Pasta trancada: as fotos dos clientes tentam entrar e esbarram no cadeado. */
export function Cadeado(p: Props) {
  return (
    <Frame {...p}>
      {/* pasta */}
      <path d="M134 54h36l10 12h80a8 8 0 0 1 8 8v88a8 8 0 0 1-8 8H134a8 8 0 0 1-8-8V62a8 8 0 0 1 8-8z" fill="#fff" />
      <path d="M126 82h142" />
      {/* cadeado */}
      <path d="M185 116v-10a12 12 0 0 1 24 0v10" />
      <rect x="177" y="116" width="40" height="34" rx="7" fill={SIGNAL} stroke={INK} />
      <circle cx="197" cy="131" r="3.5" fill="#fff" stroke="none" />
      <path d="M197 134v6" stroke="#fff" strokeWidth={2.6} />
      {/* fotos tentando entrar */}
      {[
        [26, 52, -8],
        [32, 120, 6],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x! + 22} ${y! + 18})`}>
          <rect x={x} y={y} width="44" height="36" rx="5" fill="#fff" />
          <path d={`M${x! + 6} ${y! + 29}l10-11 8 8 6-5 8 8`} stroke={MUTED} strokeWidth={1.8} />
          <circle cx={x! + 32} cy={y! + 11} r="3.5" fill={MUTED} stroke="none" />
        </g>
      ))}
      <Arrow d="M80 74h36" color="muted" />
      <Arrow d="M86 138h30" color="muted" />
    </Frame>
  );
}

/** Vitrine ainda vazia: o site do brechó esperando ser montado. */
export function Vitrine(p: Props) {
  return (
    <Frame {...p}>
      {/* janela do navegador */}
      <rect x="46" y="32" width="228" height="140" rx="12" fill="#fff" />
      <path d="M46 54h228" />
      <circle cx="60" cy="43" r="3" fill={LINE} stroke="none" />
      <circle cx="71" cy="43" r="3" fill={LINE} stroke="none" />
      <rect x="92" y="38" width="120" height="10" rx="5" fill={BENCH} stroke="none" />
      {/* título e blocos ainda por fazer */}
      <path d="M66 74h86" strokeWidth={5} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={66 + i * 66} y="92" width="56" height="62" rx="8" fill={BENCH} stroke={MUTED} strokeDasharray="5 5" />
      ))}
      {/* cabide com jaqueta no primeiro bloco */}
      <path d="M94 101a4 4 0 1 1 4 4v3M84 114l14-6 14 6" />
      <path d="M86 114l8-3c1 4 7 4 8 0l8 3 9 10-6 5-4-4v22H87v-22l-4 4-6-5z" fill={SIGNAL} stroke={INK} />
      {/* botão de adicionar */}
      <circle cx="226" cy="123" r="10" fill="#fff" stroke={MUTED} />
      <path d="M226 118v10M221 123h10" stroke={MUTED} />
    </Frame>
  );
}

/** Duas salas e um roteador no meio, com o caminho de ida e o de volta. */
export function Roteador(p: Props) {
  const pc = (x: number, y: number) => (
    <g>
      <rect x={x} y={y} width="44" height="30" rx="5" fill="#fff" />
      <path d={`M${x + 14} ${y + 38}h16M${x + 22} ${y + 30}v8`} />
    </g>
  );
  return (
    <Frame {...p}>
      <rect x="22" y="40" width="96" height="124" rx="14" fill="#fff" stroke={LINE} />
      <rect x="202" y="40" width="96" height="124" rx="14" fill="#fff" stroke={LINE} />
      {pc(48, 78)}
      {/* servidor no estoque */}
      <rect x="228" y="66" width="44" height="60" rx="6" fill="#fff" />
      <path d="M236 82h20M236 96h20M236 110h20" stroke={MUTED} />
      {/* roteador */}
      <rect x="134" y="92" width="52" height="26" rx="7" fill="#fff" />
      <path d="M146 92l-6-16M174 92l6-16" />
      <circle cx="148" cy="105" r="2.5" fill={SIGNAL} stroke="none" />
      <circle cx="158" cy="105" r="2.5" fill={SIGNAL} stroke="none" />
      {/* ida e volta */}
      <Arrow d="M96 92h34" color="signal" width={2.6} />
      <Arrow d="M190 92h34" color="signal" width={2.6} />
      <Arrow d="M224 122h-34" color="muted" dashed />
      <Arrow d="M130 122H96" color="muted" dashed />
    </Frame>
  );
}

/** Banco de dados, uma seta e uma pilha de backups vazios com cara de certo. */
export function Backup(p: Props) {
  return (
    <Frame {...p}>
      {/* banco */}
      <path d="M44 64v76c0 9 18 16 40 16s40-7 40-16V64" fill="#fff" />
      <ellipse cx="84" cy="64" rx="40" ry="16" fill="#fff" />
      <path d="M44 100c0 9 18 16 40 16s40-7 40-16" />
      {/* seta */}
      <Arrow d="M136 108h32" />
      {/* arquivos de backup vazios */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${190 + i * 10} ${46 + i * 14})`}>
          <path d="M0 0h50l14 14v84H0z" fill="#fff" />
          <path d="M50 0v14h14" />
        </g>
      ))}
      <text x="242" y="134" textAnchor="middle" fontSize="20" fontWeight="600" fill={MUTED} stroke="none" fontFamily="Inter Variable, sans-serif">
        0 B
      </text>
      {/* "concluído" */}
      <circle cx="274" cy="168" r="13" fill={SIGNAL} stroke={BENCH} strokeWidth={3} />
      <path d="M268 168l4.5 4.5 8-9" stroke="#fff" strokeWidth={2.8} />
    </Frame>
  );
}

/** Quatro servidores; a versão nova chega em três e o terceiro fica na versão velha. */
export function Servidores(p: Props) {
  return (
    <Frame {...p}>
      {/* servidor de deploy */}
      <rect x="30" y="78" width="64" height="44" rx="8" fill="#fff" />
      <path d="M44 94h36M44 106h22" stroke={MUTED} />
      {[0, 1, 2, 3].map((i) => {
        const y = 22 + i * 40;
        const old = i === 2;
        return (
          <g key={i}>
            {old ? (
              <>
                <path d={`M94 100C128 100 134 ${y + 15} 150 ${y + 15}`} stroke={MUTED} strokeDasharray="5 5" />
                <path d={`M156 ${y + 9}l12 12M168 ${y + 9}l-12 12`} stroke={MUTED} strokeWidth={2.4} />
              </>
            ) : (
              <Arrow d={`M94 100C140 100 150 ${y + 15} 190 ${y + 15}`} color="signal" />
            )}
            <rect x="196" y={y} width="94" height="30" rx="6" fill={old ? BENCH : "#fff"} stroke={old ? MUTED : INK} />
            <circle cx="210" cy={y + 15} r="3.5" fill={old ? MUTED : SIGNAL} stroke="none" />
            <path d={`M222 ${y + 15}h${old ? 26 : 40}`} stroke={MUTED} />
            {old && (
              <text x="272" y={y + 20} textAnchor="middle" fontSize="13" fontWeight="600" fill={INK} stroke="none" fontFamily="Inter Variable, sans-serif">
                v1
              </text>
            )}
          </g>
        );
      })}
    </Frame>
  );
}

/** Um pedido de fora atravessa o servidor, chega na nuvem e volta com a chave. */
export function Metadados(p: Props) {
  return (
    <Frame {...p}>
      {/* navegador de fora */}
      <rect x="20" y="70" width="60" height="44" rx="7" fill="#fff" />
      <path d="M20 82h60" />
      <circle cx="29" cy="76" r="1.8" fill={MUTED} stroke="none" />
      <circle cx="36" cy="76" r="1.8" fill={MUTED} stroke="none" />
      {/* servidor */}
      <rect x="114" y="56" width="48" height="84" rx="8" fill="#fff" />
      <path d="M124 74h28M124 88h28M124 102h18" stroke={MUTED} />
      {/* nuvem */}
      <path d="M212 152h66a26 26 0 0 0 0-52 36 36 0 0 0-68-8 30 30 0 0 0 2 60z" fill="#fff" />
      {/* chave */}
      <circle cx="232" cy="122" r="10" fill={SIGNAL} stroke={INK} />
      <circle cx="232" cy="122" r="3.2" fill="#fff" stroke="none" />
      <path d="M242 122h26M262 122v7M254 122v5" />
      {/* pedido de ida */}
      <Arrow d="M84 92h26" color="signal" dashed />
      <Arrow d="M166 112h52" color="signal" dashed />
      {/* chave voltando para fora */}
      <Arrow d="M226 156C210 182 76 184 52 120" color="muted" dashed />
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

/** Dois aplicadores correm para a mesma zona: o rápido entrega o plano novo, o lento chega depois com um velho e a zona fica vazia. */
export function Corrida(p: Props) {
  const card = (x: number, y: number, color: string) => (
    <g>
      <rect x={x} y={y} width="30" height="24" rx="4" fill="#fff" stroke={color} />
      <path d={`M${x + 7} ${y + 9}h16M${x + 7} ${y + 15}h11`} stroke={color} strokeWidth={1.6} />
    </g>
  );
  return (
    <Frame {...p}>
      {/* planner: pilha de planos */}
      <rect x="30" y="74" width="40" height="52" rx="5" fill="#fff" />
      <path d="M38 88h24M38 98h24M38 108h16" stroke={MUTED} strokeWidth={1.6} />
      <path d="M36 68h28M42 62h16" stroke={MUTED} strokeWidth={1.6} />
      {/* pista de cima: o aplicador rápido leva o plano novo */}
      <Arrow d="M80 86C110 62 150 58 214 64" color="signal" />
      {card(132, 46, SIGNAL)}
      {/* pista de baixo: o aplicador lento, com a ampulheta, leva um plano velho */}
      <Arrow d="M80 116C110 140 150 144 214 138" color="muted" dashed />
      {card(104, 128, MUTED)}
      <path d="M156 128h14l-14 18h14z" stroke={INK} strokeWidth={1.8} fill="#fff" />
      {/* zona do DNS, que ficou sem endereço */}
      <rect x="224" y="52" width="68" height="96" rx="8" fill="#fff" />
      <path d="M236 70h44" stroke={INK} strokeWidth={2.4} />
      <rect x="236" y="88" width="44" height="14" rx="3" stroke={MUTED} strokeDasharray="4 4" strokeWidth={1.6} />
      <rect x="236" y="112" width="44" height="14" rx="3" stroke={MUTED} strokeDasharray="4 4" strokeWidth={1.6} />
      <circle cx="292" cy="52" r="11" fill={SIGNAL} stroke="none" />
      <path d="M287 47l10 10M297 47l-10 10" stroke="#fff" strokeWidth={2.4} />
    </Frame>
  );
}

/** Bucket aberto: os documentos saem do balde direto para o mundo, sem passar por nenhuma chave. */
export function Bucket(p: Props) {
  return (
    <Frame {...p}>
      {/* balde */}
      <path d="M46 70h92l-12 92H58z" fill="#fff" />
      <ellipse cx="92" cy="70" rx="46" ry="10" fill="#fff" />
      {/* documentos saindo */}
      <rect x="70" y="36" width="24" height="30" rx="3" fill="#fff" />
      <path d="M76 46h12M76 53h9" stroke={MUTED} strokeWidth={1.6} />
      <rect x="98" y="28" width="24" height="30" rx="3" fill="#fff" />
      <path d="M104 38h12M104 45h9" stroke={MUTED} strokeWidth={1.6} />
      {/* cadeado aberto */}
      <rect x="80" y="104" width="24" height="20" rx="4" fill="#fff" />
      <path d="M86 104v-7a8 8 0 0 1 15-4" />
      {/* caminho até o mundo */}
      <Arrow d="M150 74C176 60 200 60 222 76" color="signal" />
      {/* globo */}
      <circle cx="252" cy="100" r="40" fill="#fff" />
      <ellipse cx="252" cy="100" rx="17" ry="40" />
      <path d="M212 100h80M218 80h68M218 120h68" stroke={MUTED} strokeWidth={1.6} />
    </Frame>
  );
}

/** Balanceador repartindo pedidos entre três servidores, e um deles caído recebendo a sua parte mesmo assim. */
export function Balanceador(p: Props) {
  const server = (y: number, down = false) => (
    <g>
      <rect x="214" y={y} width="72" height="34" rx="6" fill="#fff" stroke={down ? MUTED : INK} strokeDasharray={down ? "5 5" : undefined} />
      <path d={`M226 ${y + 12}h30M226 ${y + 22}h20`} stroke={MUTED} strokeWidth={1.6} />
      <circle cx="274" cy={y + 17} r="4" fill={down ? "none" : INK} stroke={down ? MUTED : "none"} />
    </g>
  );
  return (
    <Frame {...p}>
      {/* clientes chegando */}
      <Arrow d="M24 100h50" />
      {/* balanceador */}
      <rect x="82" y="74" width="60" height="52" rx="10" fill="#fff" />
      <path d="M98 92h28M98 100h28M98 108h28" stroke={MUTED} strokeWidth={1.6} />
      <Arrow d="M150 90C178 70 190 50 208 46" />
      <Arrow d="M150 100h58" />
      <Arrow d="M150 110C178 130 190 150 208 154" color="signal" />
      {server(30)}
      {server(84)}
      {server(138, true)}
      <circle cx="292" cy="138" r="11" fill={SIGNAL} stroke="none" />
      <path d="M287 133l10 10M297 133l-10 10" stroke="#fff" strokeWidth={2.4} />
    </Frame>
  );
}

const byId: Record<string, (p: Props) => ReactElement> = {
  padaria: Padaria,
  disco: Disco,
  placa: Placa,
  config: Config,
  cadeado: Cadeado,
  vitrine: Vitrine,
  roteador: Roteador,
  backup: Backup,
  servidores: Servidores,
  metadados: Metadados,
  corrida: Corrida,
  bucket: Bucket,
  balanceador: Balanceador,
};

export function hasIllustration(id: string): boolean {
  return id in byId;
}

export function CaseIllustration({ id, ...rest }: Props & { id?: string }) {
  const Comp = (id && byId[id]) || Generico;
  return <Comp {...rest} />;
}
