import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pasteToTerminal, usePasteTarget } from "../lib/terminalBus";

type Line = { cmd: string } | { out: string };

interface Shown {
  kind: "cmd" | "out";
  text: string;
}

const TYPE_MS = 24;
const OUT_MS = 22;

/**
 * Terminal de lição: digita o comando, espera um instante e imprime a saída, como numa sessão de verdade.
 * Começa quando aparece na tela. Com movimento reduzido, mostra tudo de uma vez.
 */
export function TerminalReplay({ host, user, lines, caption }: { host: string; user: string; lines: Line[]; caption?: string }) {
  const [shown, setShown] = useState<Shown[]>([]);
  const pasteTarget = usePasteTarget();
  const [typing, setTyping] = useState("");
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setShown([]);
    setTyping("");
    setDone(false);
    if (reduced) {
      setShown(lines.flatMap((l): Shown[] => ("cmd" in l ? [{ kind: "cmd", text: l.cmd }] : l.out.split("\n").map((t) => ({ kind: "out", text: t })))));
      setDone(true);
      return;
    }
    void (async () => {
      await sleep(350);
      for (const l of lines) {
        if (cancelled) return;
        if ("cmd" in l) {
          for (let i = 1; i <= l.cmd.length; i++) {
            if (cancelled) return;
            setTyping(l.cmd.slice(0, i));
            await sleep(TYPE_MS);
          }
          await sleep(260);
          setTyping("");
          setShown((s) => [...s, { kind: "cmd", text: l.cmd }]);
          await sleep(180);
        } else {
          for (const t of l.out.split("\n")) {
            if (cancelled) return;
            setShown((s) => [...s, { kind: "out", text: t }]);
            await sleep(OUT_MS);
          }
          await sleep(320);
        }
      }
      if (!cancelled) setDone(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, run, lines]);

  const prompt = (
    <span>
      <span className="text-[#4ADE80]">
        {user}@{host}
      </span>
      <span className="text-[#8FADFF]">:~</span>
      <span className="text-[#E6E8EC]">{user === "root" ? "# " : "$ "}</span>
    </span>
  );

  return (
    <figure ref={ref} className="overflow-hidden rounded-2xl bg-[#111318] shadow-[0_18px_40px_-24px_rgba(17,19,24,0.6)]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="ml-2 font-mono text-[12px] text-white/55">
          {user}@{host}
        </span>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Rodar de novo
        </button>
      </div>
      <pre className="min-h-[5.5rem] overflow-x-auto px-4 py-3 font-mono text-[12.8px] leading-[1.6] text-[#E6E8EC]">
        {shown.map((s, i) =>
          s.kind === "cmd" ? (
            <div key={i} className="group flex items-start gap-3">
              <span className="min-w-0 flex-1">
                {prompt}
                {s.text}
              </span>
              {pasteTarget && (
                <button
                  type="button"
                  onClick={() => pasteToTerminal(s.text)}
                  className="shrink-0 rounded px-1.5 font-sans text-[11px] text-white/50 opacity-0 ring-1 ring-white/15 transition-opacity hover:text-white focus:opacity-100 group-hover:opacity-100"
                  title="Escrever este comando na máquina de treino, sem apertar Enter"
                >
                  Colar
                </button>
              )}
            </div>
          ) : (
            <div key={i} className="text-[#C9CED8]">
              {s.text || " "}
            </div>
          ),
        )}
        {!done && (
          <div>
            {prompt}
            {typing}
            <span className="ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] animate-pulse bg-[#3B6EF5]" />
          </div>
        )}
      </pre>
      {caption && <figcaption className="border-t border-white/10 px-4 py-2 text-[12.5px] text-white/60">{caption}</figcaption>}
    </figure>
  );
}
