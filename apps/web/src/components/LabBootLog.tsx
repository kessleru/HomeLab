import type { LabLog, LabLogLine } from "@homelab/shared";
import { useEffect, useRef, useState } from "react";

/**
 * O que está acontecendo enquanto o lab sobe: os comandos do Docker, as máquinas ligando
 * e os IPs que cada uma ganhou. Lê o registro do servidor a cada 250 ms enquanto `active`.
 */
export function LabBootLog({ active, className = "" }: { active: boolean; className?: string }) {
  const [lines, setLines] = useState<LabLogLine[]>([]);
  const last = useRef(0);
  const box = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!active) return;
    let stop = false;
    setLines([]);
    last.current = 0;
    // Se a primeira resposta for de uma subida que já terminou, ela é do lab anterior: não mostra
    // e espera a subida nova começar.
    let oldRun: number | undefined;
    let shownRun: number | undefined;
    const tick = async () => {
      try {
        const res = await fetch(`/api/labs/log?after=${last.current}`);
        const log = (await res.json()) as LabLog;
        if (oldRun === undefined && shownRun === undefined && log.done) oldRun = log.run;
        if (!stop && log.run !== oldRun) {
          if (shownRun !== log.run) {
            // Começou outra subida: recomeça do zero com as linhas dela.
            shownRun = log.run;
            last.current = 0;
            const full = await fetch(`/api/labs/log?after=0`).then((r) => r.json() as Promise<LabLog>);
            last.current = full.last;
            if (!stop) setLines(full.lines.slice(-300));
          } else if (log.lines.length) {
            last.current = log.last;
            setLines((prev) => [...prev, ...log.lines].slice(-300));
          }
        }
      } catch {
        /* servidor ocupado; tenta de novo no próximo tique */
      }
      if (!stop) setTimeout(() => void tick(), 250);
    };
    void tick();
    return () => {
      stop = true;
    };
  }, [active]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines]);

  return (
    <div className={`overflow-hidden rounded-2xl bg-[#111318] shadow-terminal ${className}`}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="ml-2 font-mono text-[12px] text-white/55">homelab-sim: subindo o lab</span>
      </div>
      <pre ref={box} className="h-[300px] overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-[1.65]">
        {lines.map((l) => (
          <div key={l.seq} className="animate-[rise_160ms_ease-out]">
            {l.kind === "cmd" && (
              <>
                <span className="text-[#4ADE80]">$ </span>
                <span className="text-[#E6E8EC]">{l.text}</span>
              </>
            )}
            {l.kind === "out" && <span className="text-[#C9CED8]">{l.text}</span>}
            {l.kind === "info" && <span className="text-[#8FADFF]">› {l.text}</span>}
            {l.kind === "ok" && <span className="text-[#4ADE80]">✓ {l.text}</span>}
            {l.kind === "erro" && <span className="text-[#F87171]">✗ {l.text}</span>}
          </div>
        ))}
        {active && <span className="inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] animate-pulse bg-[#3B6EF5]" />}
      </pre>
    </div>
  );
}
