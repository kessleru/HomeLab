import { useEffect, useRef, useState } from "react";
import type { CheckResult, PublicCase } from "@homelab/shared";
import { BookOpen, CircleCheck, CircleX, ExternalLink, Lightbulb, LoaderCircle, Route } from "lucide-react";
import { prose } from "../lib/labels";
import { CaseIllustration } from "../illustrations";
import { Tag } from "./ui";

export type Mode = "guiado" | "desafio";

const hintTitle = { metodo: "Como pensar", onde: "Onde olhar", comando: "O comando" } as const;
const HINT_COST = 10;

interface Props {
  caseDef: PublicCase;
  mode: Mode;
  labReady: boolean;
  checking: boolean;
  result: CheckResult | null;
  solved: boolean;
  onCheck: () => void;
  onPlayFlow?: () => void;
}

export function CasePanel({ caseDef, mode, labReady, checking, result, solved, onCheck, onPlayFlow }: Props) {
  const [revealed, setRevealed] = useState(0);
  const [showConcept, setShowConcept] = useState(mode === "guiado");
  const score = mode === "desafio" ? Math.max(0, 100 - revealed * HINT_COST) : null;

  return (
    <div className="flex flex-col gap-6 px-6 pb-10 pt-5">
      <figure className="overflow-hidden rounded-2xl ring-1 ring-line">
        <CaseIllustration id={caseDef.illustration} className="block h-auto w-full" title={caseDef.title} />
      </figure>

      <section aria-labelledby="dor">
        <div className="flex flex-wrap items-center gap-1.5">
          {caseDef.inspiredBy ? <Tag tone="signal">Inspirado em {caseDef.inspiredBy.incident}</Tag> : <Tag>Problema comum</Tag>}
        </div>
        <h2 id="dor" className="mt-3 text-[13px] font-medium text-muted">
          O incidente
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed">{prose(caseDef.story)}</p>
      </section>

      <section aria-labelledby="objetivo" className="rounded-2xl bg-bench px-4 py-3.5 ring-1 ring-line">
        <h2 id="objetivo" className="text-[13px] font-medium text-muted">
          Seu objetivo
        </h2>
        <p className="mt-1.5 text-[14.5px] leading-relaxed">{prose(caseDef.objective)}</p>
      </section>

      <section aria-labelledby="conceito">
        <button
          type="button"
          onClick={() => setShowConcept((v) => !v)}
          aria-expanded={showConcept}
          className="flex w-full items-center gap-2 rounded-lg text-left"
        >
          <BookOpen className="size-4 text-muted" aria-hidden="true" />
          <h2 id="conceito" className="text-[14px] font-medium">
            {caseDef.concept.title}
          </h2>
          <span className="ml-auto text-[13px] text-muted">{showConcept ? "Esconder" : "Ver conceito"}</span>
        </button>
        {showConcept && (
          <p className="mt-2 animate-[rise_180ms_ease-out] text-[14px] leading-relaxed text-ink/85">{prose(caseDef.concept.body)}</p>
        )}
      </section>

      <section aria-labelledby="dicas">
        <div className="flex items-center gap-2">
          <Lightbulb className="size-4 text-muted" aria-hidden="true" />
          <h2 id="dicas" className="text-[14px] font-medium">
            Dicas
          </h2>
          {score !== null && (
            <span className="ml-auto rounded-full bg-bench px-2.5 py-0.5 text-[12.5px] tabular-nums text-muted ring-1 ring-line">
              {score} pontos
            </span>
          )}
        </div>
        <ol className="mt-3 space-y-2">
          {caseDef.hints.slice(0, revealed).map((h, i) => (
            <li key={i} className="animate-[rise_200ms_ease-out] rounded-xl bg-paper px-3.5 py-2.5 shadow-card ring-1 ring-line">
              <p className="text-[12.5px] font-medium text-muted">
                {i + 1} de {caseDef.hints.length}: {hintTitle[h.layer]}
              </p>
              <p className="mt-0.5 text-[14px] leading-relaxed">
                <InlineCode text={h.text} />
              </p>
            </li>
          ))}
        </ol>
        {revealed < caseDef.hints.length && (
          <button
            type="button"
            onClick={() => setRevealed((r) => r + 1)}
            className="mt-2 inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium ring-1 ring-line transition hover:bg-bench"
          >
            {revealed === 0 ? "Mostrar a primeira dica" : "Mostrar a próxima dica"}
            {mode === "desafio" && <span className="ml-1 font-normal text-muted">(−{HINT_COST} pontos)</span>}
          </button>
        )}
      </section>

      <section aria-labelledby="verificar">
        <h2 id="verificar" className="text-[14px] font-medium">
          Verificação
        </h2>
        <ul className="mt-3 space-y-2.5">
          {caseDef.checks.map((c, i) => {
            const item = result?.items.find((x) => x.id === c.id);
            return (
              <li key={`${c.id}-${result?.checkedAt ?? "x"}`} className="flex gap-2.5">
                {item ? (
                  item.passed ? (
                    <CircleCheck
                      className="mt-0.5 size-4 shrink-0 animate-[pop_260ms_ease-out_both] text-ok"
                      style={{ animationDelay: `${i * 70}ms` }}
                      aria-label="Passou"
                    />
                  ) : (
                    <CircleX
                      className="mt-0.5 size-4 shrink-0 animate-[pop_260ms_ease-out_both] text-fail"
                      style={{ animationDelay: `${i * 70}ms` }}
                      aria-label="Não passou"
                    />
                  )
                ) : (
                  <span className="mt-[3px] size-3.5 shrink-0 rounded-full ring-[1.5px] ring-line" aria-hidden="true" />
                )}
                <div>
                  <p className="text-[14px] leading-snug">{c.description}</p>
                  {item && !item.passed && item.message && (
                    <p className="mt-0.5 animate-[rise_200ms_ease-out] text-[13px] leading-snug text-muted">{item.message}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={onCheck}
          disabled={!labReady || checking}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-[14px] font-medium text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {checking && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {checking ? "Verificando…" : "Verificar solução"}
        </button>
        {!labReady && <p className="mt-2 text-[13px] text-muted">Suba o lab para verificar.</p>}
      </section>

      {solved && <Postmortem caseDef={caseDef} onPlayFlow={onPlayFlow} />}
    </div>
  );
}

function Postmortem({ caseDef, onPlayFlow }: { caseDef: PublicCase; onPlayFlow?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  return (
    <section ref={ref} aria-labelledby="postmortem" className="animate-[rise_260ms_ease-out] rounded-2xl bg-paper px-4 py-4 shadow-card ring-2 ring-ok/40">
      <div className="flex items-center gap-2">
        <CircleCheck className="size-5 text-ok" aria-hidden="true" />
        <h2 id="postmortem" className="text-[15px] font-semibold">
          Resolvido. Agora o postmortem.
        </h2>
      </div>
      <p className="mt-1 text-[13.5px] text-muted">
        Responder com suas palavras é o que fixa o aprendizado. As respostas ficam só nesta tela.
      </p>
      {onPlayFlow && (
        <button
          type="button"
          onClick={onPlayFlow}
          className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-signal ring-1 ring-signal/30 transition hover:bg-signal/5"
        >
          <Route className="size-3.5" aria-hidden="true" />
          Ver o antes e depois no canvas
        </button>
      )}
      <div className="mt-3 space-y-3">
        {caseDef.postmortem.questions.map((q, i) => (
          <label key={i} className="block">
            <span className="text-[14px]">{q}</span>
            <textarea
              rows={2}
              className="mt-1 w-full resize-y rounded-xl bg-paper px-3 py-2 text-[14px] ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-signal"
            />
          </label>
        ))}
      </div>
      {caseDef.postmortem.whatTheyDid && (
        <div className="mt-4 rounded-xl bg-bench px-3.5 py-3 ring-1 ring-line">
          <h3 className="text-[13px] font-medium text-muted">O que fizeram no caso real</h3>
          <p className="mt-1 text-[14px] leading-relaxed">{prose(caseDef.postmortem.whatTheyDid)}</p>
        </div>
      )}
      {caseDef.inspiredBy?.sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] text-signal hover:underline"
        >
          {s.title}
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      ))}
    </section>
  );
}

/** Mostra trechos entre crases como código, sem interpretar HTML. */
function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") ? (
          <code key={i} className="rounded-md bg-bench px-1.5 py-0.5 font-mono text-[12.5px] ring-1 ring-line">
            {p.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
