import { intToIp, ipToInt } from "@homelab/shared";
import { useMemo, useState } from "react";
import { Segmented } from "../components/ui";

/* ---------- Dividir uma rede /24 em partes iguais ---------- */

const SUBNET_TINTS = ["#DCE6FD", "#EEF0F3"];

export function SubnetWidget() {
  const [parts, setParts] = useState("4");
  const [hover, setHover] = useState<number | null>(null);
  const n = Number(parts);
  const size = 256 / n;
  const prefix = 24 + Math.log2(n);
  const base = ipToInt("192.168.10.0");
  const subnets = Array.from({ length: n }, (_, i) => {
    const start = base + i * size;
    return {
      cidr: `${intToIp(start)}/${prefix}`,
      network: intToIp(start),
      first: intToIp(start + 1),
      last: intToIp(start + size - 2),
      broadcast: intToIp(start + size - 1),
      hosts: size - 2,
    };
  });

  return (
    <div className="rounded-2xl bg-paper px-4 py-4 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px]">
          <span className="font-mono">192.168.10.0/24</span> dividida em
        </p>
        <Segmented
          label="Dividir em quantas sub-redes"
          value={parts}
          options={[
            ["1", "1"],
            ["2", "2"],
            ["4", "4"],
            ["8", "8"],
            ["16", "16"],
          ]}
          onChange={setParts}
        />
      </div>
      <div className="mt-4 flex flex-col gap-4 md:flex-row">
        <div className="shrink-0">
          <div className="grid w-[272px] grid-cols-16 gap-[1px]" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
            {Array.from({ length: 256 }, (_, a) => {
              const s = Math.floor(a / size);
              const pos = a % size;
              const color = pos === 0 ? "#111318" : pos === size - 1 ? "#6B7280" : SUBNET_TINTS[s % 2];
              return (
                <span
                  key={a}
                  onMouseEnter={() => setHover(a)}
                  onMouseLeave={() => setHover(null)}
                  className="aspect-square rounded-[3px] transition-colors"
                  style={{ background: color, outline: hover === a ? "2px solid #3B6EF5" : undefined }}
                />
              );
            })}
          </div>
          <p className="mt-2 h-5 font-mono text-[12px] text-muted">
            {hover === null ? "passe o mouse num quadrado" : `192.168.10.${hover}`}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
            <Legend color="#111318" text="endereço da rede" />
            <Legend color="#6B7280" text="broadcast" />
            <Legend color="#DCE6FD" text="máquinas" />
          </div>
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">Sub-rede</th>
                <th className="py-1 pr-3 font-medium">Máquinas vão de</th>
                <th className="py-1 pr-3 font-medium">Broadcast</th>
                <th className="py-1 font-medium">Cabem</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {subnets.map((s) => (
                <tr key={s.cidr} className="border-t border-line">
                  <td className="py-1 pr-3">{s.cidr}</td>
                  <td className="py-1 pr-3">
                    .{s.first.split(".")[3]} a .{s.last.split(".")[3]}
                  </td>
                  <td className="py-1 pr-3">.{s.broadcast.split(".")[3]}</td>
                  <td className="py-1">{s.hosts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-[13.5px] leading-relaxed text-ink/85">
        Máscara <span className="font-mono">/{prefix}</span> = <span className="font-mono">{maskString(prefix)}</span>. Cada sub-rede
        tem {size} endereços; o primeiro e o último são reservados, então sobram {size - 2} para máquinas.
      </p>
    </div>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-[3px]" style={{ background: color }} />
      {text}
    </span>
  );
}

function maskString(prefix: number): string {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return intToIp(mask);
}

/* ---------- Os quatro números são 32 bits ---------- */

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];

/** Mostra 10.10.1.10 como quatro pedaços de 8 bits. Clicar num bit liga ou desliga e o número muda na hora. */
export function BitsWidget() {
  const [octets, setOctets] = useState([10, 10, 1, 10]);
  const [sel, setSel] = useState(3);
  const value = octets[sel]!;
  const flip = (place: number) =>
    setOctets((o) => o.map((n, i) => (i === sel ? n ^ place : n)));
  const on = PLACES.filter((p) => value & p);
  return (
    <div className="rounded-2xl bg-paper px-4 py-4 ring-1 ring-line">
      <div role="group" aria-label="Pedaço do IP" className="flex flex-wrap items-center gap-1 font-mono text-[17px]">
        {octets.map((n, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-pressed={i === sel}
              onClick={() => setSel(i)}
              className={`rounded-lg px-2 py-0.5 transition ${i === sel ? "bg-signal text-white" : "ring-1 ring-line hover:ring-ink/25"}`}
            >
              {n}
            </button>
            {i < 3 && <span className="text-muted">.</span>}
          </span>
        ))}
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="font-mono text-[12px]">
          <tbody>
            <tr className="text-muted">
              {PLACES.map((p) => (
                <td key={p} className="w-11 pb-1 text-center">{p}</td>
              ))}
            </tr>
            <tr>
              {PLACES.map((p) => {
                const bit = value & p ? 1 : 0;
                return (
                  <td key={p} className="text-center">
                    <button
                      type="button"
                      onClick={() => flip(p)}
                      aria-label={`Bit que vale ${p}: ${bit === 1 ? "ligado" : "desligado"}`}
                      className={`grid size-9 place-items-center rounded-[7px] text-[14px] transition-colors ${
                        bit ? "bg-signal text-white" : "bg-bench text-muted ring-1 ring-line hover:ring-ink/25"
                      }`}
                    >
                      {bit}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 font-mono text-[13px]">
        {on.length === 0 ? "nenhum bit ligado = 0" : `${on.join(" + ")} = ${value}`}
      </p>
      <p className="mt-2 font-mono text-[12px] text-muted">
        {octets.map((n) => n.toString(2).padStart(8, "0")).join(" ")}
      </p>
    </div>
  );
}

/* ---------- Bits da máscara ---------- */

export function MaskWidget() {
  const [prefix, setPrefix] = useState(24);
  const ip = "10.10.1.10";
  const ipInt = ipToInt(ip);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const bits = useMemo(() => ipInt.toString(2).padStart(32, "0").split(""), [ipInt]);
  return (
    <div className="rounded-2xl bg-paper px-4 py-4 ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-[15px]">
          {ip}/<span className="text-signal">{prefix}</span>
        </p>
        <input
          type="range"
          min={8}
          max={30}
          value={prefix}
          onChange={(e) => setPrefix(Number(e.target.value))}
          aria-label="Tamanho da parte de rede, em bits"
          className="w-56 accent-[#3B6EF5]"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((octet) => (
          <div key={octet} className="flex gap-[2px]">
            {bits.slice(octet * 8, octet * 8 + 8).map((b, i) => {
              const index = octet * 8 + i;
              const isNet = index < prefix;
              return (
                <span
                  key={i}
                  className={`grid size-6 place-items-center rounded-[5px] font-mono text-[11px] transition-colors ${
                    isNet ? "bg-signal text-white" : "bg-bench text-muted ring-1 ring-line"
                  }`}
                >
                  {b}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[13px] sm:grid-cols-4">
        <Fact term="Máscara" value={intToIp(mask)} />
        <Fact term="Rede" value={intToIp(network)} />
        <Fact term="Broadcast" value={intToIp(broadcast)} />
        <Fact term="Máquinas" value={(total - 2).toLocaleString("pt-BR")} />
      </dl>
      <p className="mt-2 text-[13px] text-muted">
        Azul é a parte da rede: igual em todas as máquinas da mesma rede. Cinza é a parte que muda de uma máquina para outra.
      </p>
    </div>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{term}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

/* ---------- Permissões de uma pasta ---------- */

const CLASSES = ["dono", "grupo", "outros"] as const;
const BITS = [
  { key: "r", what: "ver a lista do que tem dentro (ls)" },
  { key: "w", what: "criar, renomear e apagar arquivos dentro" },
  { key: "x", what: "entrar na pasta (cd) e abrir o que tem dentro" },
] as const;

export function PermissionsWidget() {
  const [mode, setMode] = useState(0o755);
  const has = (cls: number, bit: number) => Boolean(mode & (1 << (8 - (cls * 3 + bit))));
  const toggle = (cls: number, bit: number) => setMode((m) => m ^ (1 << (8 - (cls * 3 + bit))));
  const str = "d" + CLASSES.map((_, c) => BITS.map((b, i) => (has(c, i) ? b.key : "-")).join("")).join("");
  const octal = mode.toString(8).padStart(3, "0");
  return (
    <div className="rounded-2xl bg-paper px-4 py-4 ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-[15px]">
          {str} <span className="text-muted">({octal})</span> /srv/loja/uploads
        </p>
        <div className="ml-auto flex gap-1.5">
          {[0o755, 0o750, 0o770, 0o777].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setMode(p)}
              className={`rounded-full px-2.5 py-1 font-mono text-[12px] ring-1 transition ${
                mode === p ? "bg-ink text-white ring-ink" : "ring-line hover:bg-bench"
              }`}
            >
              {p.toString(8)}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {CLASSES.map((cls, c) => (
          <div key={cls} className="rounded-xl px-3 py-2.5 ring-1 ring-line">
            <p className="text-[13px] font-medium capitalize">{cls}</p>
            <div className="mt-1.5 flex gap-1.5">
              {BITS.map((b, i) => (
                <button
                  key={b.key}
                  type="button"
                  aria-pressed={has(c, i)}
                  onClick={() => toggle(c, i)}
                  className={`grid size-8 place-items-center rounded-lg font-mono text-[13px] transition ${
                    has(c, i) ? "bg-signal text-white" : "bg-bench text-muted ring-1 ring-line"
                  }`}
                >
                  {b.key}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] leading-snug text-ink/80">{describe(BITS.map((_, i) => has(c, i)))}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function describe([r, w, x]: boolean[]): string {
  if (!r && !w && !x) return "Não pode nada nesta pasta.";
  if (w && !x) return "O w sozinho não adianta: sem x não dá para entrar, então também não dá para criar nada.";
  const can = BITS.filter((_, i) => [r, w, x][i]).map((b) => b.what);
  return `Pode ${can.join("; ")}.`;
}
