import type { NodeInspect } from "@homelab/shared";
import { ScanSearch, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inspectNode } from "../api";

const REFRESH_MS = 2500;

/**
 * Raio-X de uma máquina: lê de dentro dela, a cada 2,5 s, o que está valendo agora. Linha que apareceu desde a
 * leitura anterior fica azul por um instante, para a pessoa ver o efeito do comando que acabou de rodar.
 */
export function MachineInspector({ labId, nodeId, name, onClose }: { labId: string; nodeId: string; name: string; onClose: () => void }) {
  const [data, setData] = useState<NodeInspect | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    let stop = false;
    seen.current = null;
    setData(null);
    const load = async () => {
      // Aba escondida não precisa de Raio-X: espera ela voltar em vez de rodar o script na máquina à toa.
      if (document.visibilityState !== "visible") {
        if (!stop) setTimeout(() => void load(), REFRESH_MS);
        return;
      }
      try {
        const d = await inspectNode(labId, nodeId);
        if (stop) return;
        const keys = new Set(lines(d));
        if (seen.current) setFresh(new Set([...keys].filter((k) => !seen.current!.has(k))));
        seen.current = keys;
        setData(d);
        setError(null);
      } catch (err) {
        if (!stop) setError((err as Error).message);
      }
      if (!stop) setTimeout(() => void load(), REFRESH_MS);
    };
    void load();
    return () => {
      stop = true;
    };
  }, [labId, nodeId]);

  const row = (key: string, content: React.ReactNode) => (
    <li key={key} className={`rounded px-1.5 py-0.5 transition-colors duration-700 ${fresh.has(key) ? "bg-signal/10 text-signal" : ""}`}>
      {content}
    </li>
  );

  return (
    <aside
      aria-label={`Raio-X de ${name}`}
      className="flex max-h-full w-[340px] animate-[rise_200ms_ease-out] flex-col rounded-2xl bg-paper/95 shadow-card ring-1 ring-line backdrop-blur"
    >
      <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <ScanSearch className="size-4 text-signal" aria-hidden="true" />
        <p className="text-[13px] font-medium">Raio-X de {name}</p>
        <button type="button" onClick={onClose} className="-m-1 ml-auto rounded-md p-1 text-muted hover:bg-bench hover:text-ink" aria-label="Fechar o Raio-X">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 space-y-3 overflow-y-auto px-3.5 py-3 font-mono text-[11.5px] leading-relaxed">
        {error && <p className="font-sans text-[12.5px] text-fail">{error}</p>}
        {!data && !error && <p className="font-sans text-[12.5px] text-muted">Lendo a máquina…</p>}
        {data && (
          <>
            <Section title="Endereços">
              {data.addresses.map((a) => row(`addr ${a.iface} ${a.cidr}`, `${a.iface}  ${a.cidr}`))}
            </Section>
            <Section title="Rotas" empty="nenhuma rota">
              {data.routes.map((r) => row(`route ${r}`, r))}
            </Section>
            <Section title="Portas abertas" empty="nenhum programa esperando conexão">
              {data.listening.map((l) => row(`listen ${l.proto} ${l.address}:${l.port}`, `${l.proto}  ${l.address}:${l.port}`))}
            </Section>
            {data.firewall && (
              <Section title="Firewall (iptables -S)">{data.firewall.map((r) => row(`fw ${r}`, r))}</Section>
            )}
            <Section title="Processos">
              {data.processes.map((p) => row(`ps ${p.pid} ${p.command}`, `${p.pid.padStart(5)}  ${p.user}  ${p.command}`))}
            </Section>
            <Section title="Disco">
              {data.disk.map((d) => row(`df ${d.mount} ${d.percent}`, `${d.mount}  ${d.used} de ${d.size} (${d.percent})`))}
            </Section>
          </>
        )}
      </div>
    </aside>
  );
}

function lines(d: NodeInspect): string[] {
  return [
    ...d.addresses.map((a) => `addr ${a.iface} ${a.cidr}`),
    ...d.routes.map((r) => `route ${r}`),
    ...d.listening.map((l) => `listen ${l.proto} ${l.address}:${l.port}`),
    ...(d.firewall ?? []).map((r) => `fw ${r}`),
    ...d.processes.map((p) => `ps ${p.pid} ${p.command}`),
    ...d.disk.map((x) => `df ${x.mount} ${x.percent}`),
  ];
}

function Section({ title, empty, children }: { title: string; empty?: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h3 className="mb-1 font-sans text-[11.5px] font-medium text-muted">{title}</h3>
      {children.length ? <ul className="space-y-0.5 break-all">{children}</ul> : <p className="text-muted">{empty ?? "nada"}</p>}
    </section>
  );
}
