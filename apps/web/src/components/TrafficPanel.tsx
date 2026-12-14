import type { TrafficEvent } from "@homelab/shared";
import { Activity, X } from "lucide-react";
import { PROTO_COLOR } from "../lib/useLiveTraffic";

function hhmmss(t: number): string {
  return new Date(t).toLocaleTimeString("pt-BR", { hour12: false });
}

/** Registro do tráfego ao vivo: os últimos pacotes que as máquinas receberam, do mais novo para o mais velho. */
export function TrafficPanel({
  log,
  warning,
  dropped,
  nameOf,
  onClose,
}: {
  log: TrafficEvent[];
  warning: string | null;
  dropped: number;
  nameOf: (id: string) => string;
  onClose: () => void;
}) {
  // Fica numa faixa embaixo do desenho, e não por cima dele: por cima, cobria máquinas e terminais.
  return (
    <section
      aria-label="Tráfego ao vivo"
      className="shrink-0 animate-[rise_200ms_ease-out] rounded-panel bg-paper px-4 py-3 ring-1 ring-line"
    >
      <div className="flex items-start gap-2">
        <Activity className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden="true" />
        <p className="text-[13px] font-medium leading-snug">Tráfego ao vivo</p>
        <button
          type="button"
          onClick={onClose}
          className="-m-1 ml-auto rounded-md p-1 text-muted hover:bg-bench hover:text-ink"
          aria-label="Desligar o tráfego ao vivo"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {warning ? (
        <p className="mt-2.5 text-[12.5px] leading-snug text-fail">{warning}</p>
      ) : log.length === 0 ? (
        <p className="mt-2.5 text-[12.5px] leading-snug text-muted">
          Rode um comando de rede num terminal, como <code className="font-mono">ping</code> ou{" "}
          <code className="font-mono">wget</code>, e os pacotes aparecem aqui e nos fios.
        </p>
      ) : (
        <ol className="mt-2.5 max-h-[112px] space-y-1 overflow-y-auto pr-1" aria-live="off">
          {log.map((e, i) => (
            <li key={`${e.t}-${i}`} className="flex gap-2 font-mono text-[11.5px] leading-snug">
              <span className="text-muted">{hhmmss(e.t)}</span>
              <span className="mt-[5px] size-1.5 shrink-0 rounded-full" style={{ background: PROTO_COLOR[e.proto] }} aria-hidden="true" />
              <span className="min-w-0">
                <span className="font-medium text-ink">
                  {e.from ? nameOf(e.from) : "fora do lab"} → {nameOf(e.to)}
                </span>{" "}
                <span className="text-ink/75">{e.text.replace(/^[^:]+: /, "")}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {dropped > 0 && <p className="mt-2 text-[11.5px] text-muted">{dropped} pacotes não desenhados (chegaram rápido demais).</p>}
    </section>
  );
}
