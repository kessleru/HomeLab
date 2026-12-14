import { practiceLabId, type CheckItemResult, type LabState, type PublicLesson, type PublicTryBlock } from "@homelab/shared";
import { CircleCheck, LoaderCircle, Play, Power, SquareTerminal } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api";
import { XTerm } from "../components/XTerm";
import { LabBootLog } from "../components/LabBootLog";
import { ClayLoading } from "../components/ClayLoading";
import { useLabGone } from "../lib/useLabGone";
import { Inline, Md } from "../lib/md";

/**
 * Prática dentro da lição: uma máquina de verdade (container) com terminal ao lado do texto.
 * Os blocos "try" usam o contexto para conferir na máquina.
 */

type Status = "desligada" | "ligando" | "pronta" | "erro";

interface PracticeState {
  lessonId: string;
  status: Status;
  lab?: LabState;
  error?: string;
  start: () => void;
  stop: () => void;
  check: (tryId: string) => Promise<CheckItemResult>;
}

const PracticeContext = createContext<PracticeState | null>(null);

const GONE = "A máquina de treino foi desligada porque outro lab subiu no lugar dela (só um roda por vez). Ligue de novo para continuar.";

export function usePractice(lesson: PublicLesson | undefined): PracticeState | null {
  const [status, setStatus] = useState<Status>("desligada");
  const [lab, setLab] = useState<LabState | undefined>();
  const [error, setError] = useState<string | undefined>();
  const specId = lesson ? practiceLabId(lesson.id) : "";

  useEffect(() => {
    setStatus("desligada");
    setLab(undefined);
    setError(undefined);
    if (!lesson?.practice) return;
    // Se a máquina desta lição já está ligada (outra aba, recarregou a página), reaproveita.
    api.currentLab().then((cur) => {
      if (cur?.caseId === specId && cur.status === "pronto") {
        setLab(cur);
        setStatus("pronta");
      }
    }, () => undefined);
  }, [lesson, specId]);

  const start = useCallback(() => {
    setStatus("ligando");
    setError(undefined);
    api.startLab(specId).then(
      (l) => {
        setLab(l);
        setStatus("pronta");
      },
      (e: Error) => {
        setError(e.message);
        setStatus("erro");
      },
    );
  }, [specId]);

  const stop = useCallback(() => {
    if (lab) void api.stopLab(lab.id).catch(() => undefined);
    setLab(undefined);
    setStatus("desligada");
  }, [lab]);

  useLabGone(lab?.id, () => {
    setLab(undefined);
    setStatus("erro");
    setError(GONE);
  });

  const check = useCallback(
    async (tryId: string) => {
      if (!lab) throw new Error("Ligue a máquina de treino primeiro.");
      return api.checkOne(lab.id, tryId);
    },
    [lab],
  );

  if (!lesson?.practice) return null;
  return { lessonId: lesson.id, status, ...(lab ? { lab } : {}), ...(error ? { error } : {}), start, stop, check };
}

export function PracticeProvider({ value, children }: { value: PracticeState | null; children: ReactNode }) {
  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}

/** Coluna com o terminal da máquina de treino. */
export function PracticeDock({ practice, lesson }: { practice: PracticeState; lesson: PublicLesson }) {
  const nodes = lesson.practice?.nodes ?? [];
  const [node, setNode] = useState(nodes[0]?.id ?? "");
  useEffect(() => setNode(nodes[0]?.id ?? ""), [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <aside
      aria-label="Máquina de treino"
      className={`flex h-full shrink-0 flex-col border-l border-line bg-bench/60 transition-[width] duration-300 ${
        practice.status === "pronta" ? "w-[min(42vw,560px)]" : "w-[340px]"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <SquareTerminal className="size-4 text-muted" aria-hidden="true" />
        <h2 className="text-[14px] font-medium">Máquina de treino</h2>
        {practice.status === "pronta" && (
          <button
            type="button"
            onClick={practice.stop}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] text-muted ring-1 ring-line transition hover:bg-paper hover:text-ink"
          >
            <Power className="size-3.5" aria-hidden="true" />
            Desligar
          </button>
        )}
      </div>
      {practice.status === "pronta" && practice.lab ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {nodes.length > 1 && (
            <div className="flex gap-1 px-3 pt-3" role="tablist">
              {nodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="tab"
                  aria-selected={node === n.id}
                  onClick={() => setNode(n.id)}
                  className={`rounded-full px-3 py-1 text-[12.5px] transition ${
                    node === n.id ? "bg-ink text-white" : "text-ink/70 ring-1 ring-line hover:bg-paper"
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          )}
          <div className="m-3 min-h-0 flex-1 overflow-hidden rounded-xl bg-[#111318] p-2 shadow-terminal">
            <XTerm key={`${practice.lab.id}-${node}`} labId={practice.lab.id} nodeId={node} />
          </div>
        </div>
      ) : practice.status === "ligando" ? (
        <div className="flex flex-1 flex-col justify-center gap-4 p-3">
          <ClayLoading label="Ligando a máquina de treino…" hideLabel />
          <LabBootLog active />
        </div>
      ) : (
        <div className="grid flex-1 place-items-center px-8 text-center">
          <div>
            <p className="text-[14.5px] leading-relaxed text-ink/80">
              {nodes.length === 1
                ? `Uma máquina Linux de verdade (${nodes[0]!.label}) para você rodar os comandos desta lição.`
                : `${nodes.length} máquinas Linux de verdade, ligadas em rede, para você rodar os comandos desta lição.`}
            </p>
            <button
              type="button"
              onClick={practice.start}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-white transition hover:bg-ink/90"
            >
              <Play className="size-4" aria-hidden="true" />
              Ligar a máquina de treino
            </button>
            {practice.error && <p className="mt-3 text-[13px] text-fail">{practice.error}</p>}
          </div>
        </div>
      )}
    </aside>
  );
}

/** Bloco "tente você": a tarefa e o botão que confere na máquina de treino. */
export function TryBlockView({ block }: { block: PublicTryBlock }) {
  const practice = useContext(PracticeContext);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckItemResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ready = practice?.status === "pronta";

  const run = () => {
    if (!practice) return;
    setChecking(true);
    setError(null);
    practice
      .check(block.id)
      .then(setResult, (e: Error) => setError(e.message))
      .finally(() => setChecking(false));
  };

  return (
    <section
      className={`rounded-2xl px-4 py-4 ring-1 transition-colors ${result?.passed ? "bg-ok/5 ring-ok/40" : "bg-paper ring-line"}`}
    >
      <div className="flex items-start gap-3">
        <SquareTerminal className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-signal">Tente na máquina de treino</p>
          <Md text={block.task} className="mt-1 text-[15px] leading-relaxed" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={!ready || checking}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-white transition hover:bg-ink/90 disabled:bg-line disabled:text-muted"
            >
              {checking && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
              Conferir na máquina
            </button>
            {!ready && <span className="text-[13px] text-muted">Ligue a máquina de treino ao lado para conferir.</span>}
          </div>
          {error && <p className="mt-2 text-[13.5px] text-fail">{error}</p>}
          {result && (
            <div key={String(result.passed) + (result.message ?? "")} className="mt-3 animate-[rise_200ms_ease-out] text-[14px] leading-relaxed">
              {result.passed ? (
                <p className="flex gap-2 text-ok">
                  <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span className="text-ink/90">
                    <Inline text={block.done} />
                  </span>
                </p>
              ) : (
                <p className="text-ink/85">
                  <Inline text={result.message ?? block.failHint} />
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
