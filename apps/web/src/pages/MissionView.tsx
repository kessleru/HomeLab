import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { MISSION_LEVELS, chipFlags, commandDoc, missionLevelName, type LabState, type MissionLevel, type PublicMission } from "@homelab/shared";
import { ArrowLeft, Check, Flag, Keyboard, LoaderCircle, Lock, Play } from "lucide-react";
import { api } from "../api";
import { XTerm } from "../components/XTerm";
import { ClayLoading } from "../components/ClayLoading";
import { LabBootLog } from "../components/LabBootLog";
import { Inline, Md } from "../lib/md";
import { useLabGone } from "../lib/useLabGone";
import { markStep, stepState } from "../lib/challengeProgress";
import { prefs } from "../lib/labels";

type Editor = "nano" | "vi";

const COLA: Record<Editor, { title: string; note: string; keys: [string, string][] }> = {
  nano: {
    title: "Cola do nano",
    note: "O ^ da barra de baixo do nano é o Ctrl.",
    keys: [
      ["Setas", "andar pelo texto"],
      ["Ctrl+O", "gravar; o Enter confirma o nome"],
      ["Ctrl+X", "sair (pergunta se grava: Y ou N)"],
      ["Ctrl+K", "recortar a linha"],
      ["Ctrl+U", "colar a linha"],
      ["Ctrl+W", "procurar"],
      ["Alt+U", "desfazer"],
      ["Ctrl+⇧+V", "colar do navegador"],
    ],
  },
  vi: {
    title: "Cola do vi",
    note: "O vi abre no modo de comando: as teclas são ordens, não texto.",
    keys: [
      ["i", "começar a escrever onde está o cursor"],
      ["o", "abrir uma linha embaixo e escrever"],
      ["Esc", "parar de escrever"],
      ["G", "ir para a última linha"],
      ["dd", "apagar a linha"],
      [":wq", "gravar e sair (Esc antes)"],
      [":q!", "sair sem gravar"],
    ],
  },
};

const dateFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });

export function Chips({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.map((c) => (
        <code
          key={c}
          className={`rounded-md px-1.5 py-0.5 font-mono text-[11.5px] ${dark ? "bg-white/10 text-white/90" : "bg-bench text-ink ring-1 ring-line"}`}
        >
          {c}
        </code>
      ))}
    </span>
  );
}

/** O primeiro comando do passo que nenhum passo anterior da missão usou: a explicação dele já vem aberta. */
function firstNew(mission: PublicMission, index: number): string | undefined {
  const seen = new Set(mission.steps.slice(0, index).flatMap((s) => s.challenge.commands.map((k) => commandDoc(k)?.key)));
  return mission.steps[index]?.challenge.commands.find((k) => !seen.has(commandDoc(k)?.key));
}

/** Chips que abrem a explicação do comando ali mesmo, com as opções do chip destacadas. */
function CommandChips({ items, first }: { items: string[]; first: string | undefined }) {
  const [open, setOpen] = useState<string | undefined>(first);
  const doc = open ? commandDoc(open) : undefined;
  const marked = open && doc ? chipFlags(open, doc) : [];
  return (
    <>
      <span className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((k) => (
          <button
            key={k}
            type="button"
            aria-expanded={open === k}
            onClick={() => setOpen((o) => (o === k ? undefined : k))}
            className={`cursor-pointer rounded-md px-1.5 py-0.5 font-mono text-[11.5px] ring-1 transition-colors ${
              open === k ? "bg-signal text-white ring-signal" : "bg-paper text-ink ring-line hover:ring-signal/60"
            }`}
          >
            {k}
          </button>
        ))}
      </span>
      {doc && (
        <div className="mt-2.5 border-t border-line pt-2.5">
          <Md text={doc.what} className="text-[13px] leading-relaxed text-ink/90" />
          {doc.flags && (
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
              {doc.flags.map(([f, d]) => (
                <div key={f} className={`col-span-2 grid grid-cols-subgrid rounded-md px-1.5 py-0.5 ${marked.includes(f) ? "bg-signal/10" : ""}`}>
                  <dt className="font-mono text-[12px] whitespace-nowrap">{f}</dt>
                  <dd className="leading-snug"><Inline text={d} /></dd>
                </div>
              ))}
            </dl>
          )}
          {doc.example && (
            <pre className="mt-2 rounded-lg bg-[#16181d] px-3 py-2 font-mono whitespace-pre-wrap [overflow-wrap:anywhere] text-[11.5px] leading-relaxed text-white/90">
              <span className="text-white/45">$ </span>
              {doc.example.cmd}
              {doc.example.out ? `\n${doc.example.out}` : ""}
            </pre>
          )}
          {doc.note && <Md text={doc.note} className="mt-2 text-[12.5px] leading-relaxed text-muted" />}
        </div>
      )}
    </>
  );
}

const WIDTH_KEY = "missao:largura";
const WIDTH_DEFAULT = 420;

function clampWidth(w: number): number {
  return Math.round(Math.max(340, Math.min(w, window.innerWidth - 480)));
}

/** Largura da coluna dos passos, lembrada entre visitas e sempre deixando espaço para o terminal. */
function useColumnWidth(): [number, (w: number) => void] {
  const [width, setWidth] = useState(() => clampWidth(Number(prefs.get(WIDTH_KEY)) || WIDTH_DEFAULT));
  useEffect(() => {
    const onResize = () => setWidth((w) => clampWidth(w));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const set = useCallback((w: number) => {
    const c = clampWidth(w);
    setWidth(c);
    prefs.set(WIDTH_KEY, String(c));
  }, []);
  return [width, set];
}

/** Borda arrastável entre os passos e o terminal. Setas também mudam a largura; dois cliques voltam ao tamanho padrão. */
function ColumnHandle({ width, onChange }: { width: number; onChange: (w: number) => void }) {
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    const move = (ev: PointerEvent) => onChange(startW + ev.clientX - startX);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura da coluna dos passos"
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onDoubleClick={() => onChange(WIDTH_DEFAULT)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onChange(width - 24);
        if (e.key === "ArrowRight") onChange(width + 24);
      }}
      className="group absolute top-0 bottom-0 z-20 w-2 -translate-x-1 cursor-col-resize outline-none"
      style={{ left: width }}
    >
      <span className="mx-auto block h-full w-px bg-transparent transition-colors group-hover:bg-signal group-focus-visible:bg-signal" />
    </div>
  );
}

type Status = "desligada" | "ligando" | "pronta" | "erro";

/** Uma missão do dia: os passos à esquerda, um de cada vez, e a máquina de verdade à direita. */
export function MissionView({ level }: { level: MissionLevel }) {
  const [missions, setMissions] = useState<PublicMission[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("desligada");
  const [lab, setLab] = useState<LabState | undefined>();
  const [labError, setLabError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const [width, setWidth] = useColumnWidth();
  const [cola, setCola] = useState<Editor | null>(null);
  const line = useRef("");

  const m = missions?.find((x) => x.level === level);

  useEffect(() => {
    api.missionsToday().then(setMissions, (e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    setStatus("desligada");
    setLab(undefined);
    setLabError(null);
    if (!m) return;
    api.currentLab().then((cur) => {
      if (cur?.caseId === m.id && cur.status === "pronto") {
        setLab(cur);
        setStatus("pronta");
      }
    }, () => undefined);
  }, [m?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useLabGone(lab?.id, () => {
    setLab(undefined);
    setStatus("erro");
    setLabError("A máquina foi desligada porque outro lab subiu no lugar dela. Ligue de novo para continuar.");
  });

  const start = () => {
    if (!m) return;
    setStatus("ligando");
    setLabError(null);
    api.startLab(m.id).then(
      (l) => {
        setLab(l);
        setStatus("pronta");
      },
      (e: Error) => {
        setLabError(e.message);
        setStatus("erro");
      },
    );
  };

  // A cola do editor aparece quando a pessoa abre o nano ou o vi, e some quando o prompt volta.
  const onInput = useCallback((data: string) => {
    for (const ch of data) {
      if (ch === "\r") {
        const cmd = line.current.trim();
        if (/^nano(\s|$)/.test(cmd)) setCola("nano");
        else if (/^(vi|vim)(\s|$)/.test(cmd)) setCola("vi");
        line.current = "";
      } else if (ch === "\x7f") line.current = line.current.slice(0, -1);
      else if (ch >= " ") line.current += ch;
    }
  }, []);
  const host = m?.host ?? "";
  const onOutput = useCallback(
    (data: string) => {
      // eslint-disable-next-line no-control-regex
      const clean = data.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "");
      if (host && new RegExp(`${host}:[^\\s]*[#$] $`).test(clean)) setCola((x) => (x ? null : x));
    },
    [host],
  );

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!missions) return <ClayLoading label="Abrindo o desafio do dia…" className="py-24" />;
  if (!m) return <p className="p-8 text-fail">Não há missão deste nível hoje.</p>;

  const states = m.steps.map((s) => stepState(m.id, s.id));
  const current = states.findIndex((x) => !x);
  const editors = m.steps.map((s) => s.challenge.editor).filter(Boolean) as Editor[];

  return (
    <div className="relative grid h-full" style={{ gridTemplateColumns: `${width}px 1fr` }}>
      <ColumnHandle width={width} onChange={setWidth} />
      <aside className="min-w-0 overflow-y-auto border-r border-line px-6 py-5">
        <a href="#/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Início
        </a>
        <p className="mt-3 text-[12px] font-semibold text-signal">Desafio do dia, {dateFmt.format(new Date())}</p>
        <div role="tablist" aria-label="Nível" className="mt-3 flex gap-1 rounded-full bg-bench p-1 ring-1 ring-line">
          {MISSION_LEVELS.map((l) => (
            <a
              key={l}
              role="tab"
              aria-selected={l === level}
              href={`#/desafio/${l}`}
              className={`flex-1 rounded-full py-1.5 text-center text-[12.5px] font-semibold transition ${
                l === level ? "bg-paper text-ink shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-muted hover:text-ink"
              }`}
            >
              {missionLevelName[l]}
            </a>
          ))}
        </div>

        <ol className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2">
          {m.steps.map((s, i) => (
            <Step
              key={`${m.id}-${s.id}`}
              index={i}
              mission={m}
              step={s}
              state={states[i] ?? null}
              open={i === current}
              locked={current !== -1 && i > current}
              labId={status === "pronta" ? lab?.id : undefined}
              onDone={() => setTick((t) => t + 1)}
            />
          ))}
        </ol>
        {current === -1 && (
          <p className="mt-4 rounded-xl bg-ok/5 px-4 py-3 text-[14px] leading-relaxed ring-1 ring-ok/30">
            Missão completa. Amanhã tem outra.
          </p>
        )}
      </aside>

      <section className="flex min-h-0 flex-col bg-frame p-4">
        {status === "pronta" && lab ? (
          <div className="flex min-h-0 flex-1 gap-3">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[14px] bg-[#111318] p-2 shadow-terminal">
              <XTerm key={lab.id} labId={lab.id} nodeId={m.host} onInput={onInput} onOutput={onOutput} />
            </div>
            {(editors.length > 0 || cola) && (
              <div className="flex w-[250px] shrink-0 flex-col gap-2">
                {cola ? (
                  <Cola editor={cola} onClose={() => setCola(null)} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setCola(editors[0] ?? "nano")}
                    className="inline-flex items-center gap-2 self-start rounded-full bg-paper px-3 py-1.5 text-[13px] ring-1 ring-line hover:bg-bench"
                  >
                    <Keyboard className="size-4" aria-hidden="true" />
                    Cola do {editors[0] ?? "nano"}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : status === "ligando" ? (
          <div className="flex flex-1 flex-col justify-center gap-4">
            <ClayLoading label="Ligando a máquina…" hideLabel />
            <LabBootLog active />
          </div>
        ) : (
          <div className="grid flex-1 place-items-center text-center">
            <div>
              <button
                type="button"
                onClick={start}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-medium text-white transition hover:bg-ink/90"
              >
                <Play className="size-4" aria-hidden="true" />
                Ligar a máquina
              </button>
              {labError && <p className="mx-auto mt-3 max-w-md text-[13px] text-fail">{labError}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Step({
  index,
  mission,
  step,
  state,
  open,
  locked,
  labId,
  onDone,
}: {
  index: number;
  mission: PublicMission;
  step: PublicMission["steps"][number];
  state: "flag" | "solucao" | null;
  open: boolean;
  locked: boolean;
  labId: string | undefined;
  onDone: () => void;
}) {
  const c = step.challenge;
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const isOpen = open || expanded;
  const label = c.goal.type === "flag" ? `Flag ${index + 1}` : `Passo ${index + 1}`;

  const submit = () => {
    if (!labId) return;
    setChecking(true);
    setMsg(null);
    api
      .answer(labId, step.id, c.goal.type === "estado" ? "-" : text)
      .then((r) => {
        if (r.correct) {
          markStep(mission.id, step.id, showSolution);
          setExpanded(true);
          onDone();
        } else {
          setMsg(
            c.goal.type === "flag"
              ? "Essa não é a flag desta máquina. Confira se copiou inteira, com flag{ e }."
              : c.goal.type === "resposta"
                ? "Resposta errada. Confira de novo na máquina."
                : "A máquina ainda não está do jeito pedido.",
          );
        }
      }, (e: Error) => setMsg(e.message))
      .finally(() => setChecking(false));
  };

  return (
    <li
      className={`rounded-[14px] px-4 py-3 ring-1 transition ${
        state ? "bg-ok/5 ring-ok/30" : open ? "ring-2 ring-signal" : "ring-line"
      } ${locked ? "opacity-55" : ""}`}
    >
      <button
        type="button"
        disabled={locked || open}
        onClick={() => setExpanded((x) => !x)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2 text-[14px] font-semibold">
          {state ? <Check className="size-4 text-ok" aria-hidden="true" /> : locked ? <Lock className="size-3.5 text-muted" aria-hidden="true" /> : <Flag className="size-3.5 text-signal" aria-hidden="true" />}
          {label} · {c.title}
        </span>
        <code className="shrink-0 font-mono text-[11.5px] text-muted">{c.commands[0]}</code>
      </button>

      {isOpen && !locked && (
        <div className="mt-2">
          <Md text={c.story} className="text-[13.5px] leading-relaxed text-ink/90" />
          <div className="mt-3 rounded-[10px] bg-bench px-3 py-2.5 text-[13px] leading-relaxed">
            <p className="text-[12px] font-semibold text-signal">Comandos deste passo</p>
            <CommandChips items={c.commands} first={firstNew(mission, index)} />
          </div>

          {!state && (
            <>
              <div className="mt-3 grid gap-1.5">
                {c.hints.slice(0, hints).map((h, i) => (
                  <p key={i} className="rounded-[10px] bg-[#f2f5ff] px-3 py-2 text-[13px] ring-1 ring-[#d6e0fd]">
                    <b>Dica {i + 1}.</b> <Inline text={h} />
                  </p>
                ))}
              </div>
              <div className="mt-2 flex gap-3 text-[12.5px]">
                {hints < c.hints.length && (
                  <button type="button" onClick={() => setHints(hints + 1)} className="text-muted underline-offset-2 hover:text-ink hover:underline">
                    {hints === 0 ? "Dica" : "Outra dica"}
                  </button>
                )}
                {!showSolution && (
                  <button type="button" onClick={() => setShowSolution(true)} className="text-muted underline-offset-2 hover:text-ink hover:underline">
                    Ver a solução
                  </button>
                )}
              </div>

              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                {c.goal.type !== "estado" && (
                  <input
                    aria-label={c.goal.type === "flag" ? "Flag" : c.goal.label}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={c.goal.type === "flag" ? "flag{...}" : c.goal.label}
                    autoComplete="off"
                    spellCheck={false}
                    className="min-w-0 flex-1 rounded-[10px] px-3 py-2 font-mono text-[12.5px] ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-signal"
                  />
                )}
                <button
                  type="submit"
                  disabled={!labId || checking || (c.goal.type !== "estado" && !text.trim())}
                  className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-signal/90 disabled:bg-line disabled:text-muted"
                >
                  {checking && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
                  {c.goal.type === "estado" ? "Conferir na máquina" : "Conferir"}
                </button>
              </form>
              {!labId && <p className="mt-2 text-[12.5px] text-muted">Ligue a máquina ao lado para conferir.</p>}
              {msg && <p className="mt-2 text-[13px] text-fail" role="status">{msg}</p>}
            </>
          )}

          {(state || showSolution) && (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-[13px] font-semibold">Como resolver</p>
              <ol className="mt-2 grid gap-2.5">
                {c.solution.map((s, i) => (
                  <li key={i} className="text-[13px] leading-relaxed">
                    <code className="block whitespace-pre-wrap break-words rounded-lg bg-[#111318] px-3 py-1.5 font-mono text-[12px] text-[#E6E8EC]">{s.cmd}</code>
                    <span className="mt-1 block text-ink/80">
                      <Inline text={s.what} />
                    </span>
                  </li>
                ))}
              </ol>
              {state && <Md text={c.takeaway} className="mt-3 text-[13px] leading-relaxed text-ink/85" />}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Cola({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const c = COLA[editor];
  return (
    <div className="rounded-[14px] bg-paper p-3.5 ring-1 ring-line">
      <div className="flex items-start justify-between">
        <h3 className="text-[14px] font-semibold">{c.title}</h3>
        <button type="button" onClick={onClose} className="text-[12px] text-muted hover:text-ink">
          fechar
        </button>
      </div>
      <p className="mb-2 text-[12px] text-muted">{c.note}</p>
      {c.keys.map(([k, what]) => (
        <div key={k} className="grid grid-cols-[76px_1fr] items-center gap-2 border-t border-line py-1.5 text-[13px]">
          <kbd className="rounded-md bg-bench px-1.5 py-0.5 text-center font-mono text-[11.5px] font-semibold ring-1 ring-line">{k}</kbd>
          <span>{what}</span>
        </div>
      ))}
    </div>
  );
}
