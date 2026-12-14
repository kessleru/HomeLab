import { useEffect, useRef, useState } from "react";
import type { CheckResult, Debrief, PublicCase } from "@homelab/shared";
import {
  BookOpen,
  ChevronDown,
  CircleCheck,
  CircleX,
  ExternalLink,
  Lightbulb,
  LoaderCircle,
  NotebookPen,
  Route,
  Wrench,
} from "lucide-react";
import { prefs, prose } from "../lib/labels";
import { CaseIllustration } from "../illustrations";
import { Tag } from "./ui";
import { pasteToTerminal, usePasteTarget } from "../lib/terminalBus";

export type Mode = "guiado" | "desafio";

const hintTitle = { metodo: "Como pensar", onde: "Onde olhar", comando: "O comando" } as const;
const HINT_COST = 10;

interface Props {
  caseDef: PublicCase;
  mode: Mode;
  labReady: boolean;
  checking: boolean;
  result: CheckResult | null;
  /** Só chega depois que todas as verificações passam. */
  debrief: Debrief | null;
  onCheck: () => void;
  onPlayFlow?: () => void;
}

export function CasePanel({ caseDef, mode, labReady, checking, result, debrief, onCheck, onPlayFlow }: Props) {
  const [revealed, setRevealed] = useState(0);
  const [guess, setGuess] = useSavedText(`palpite:${caseDef.id}`);
  const score = mode === "desafio" ? Math.max(0, 100 - revealed * HINT_COST) : null;
  const building = caseDef.kind === "construir";
  const pasteTarget = usePasteTarget();
  const nodeName = (id: string) => caseDef.nodes.find((n) => n.id === id)?.label ?? id;

  return (
    <div className="flex flex-col gap-6 px-6 pb-10 pt-5">
      <figure className="overflow-hidden rounded-2xl ring-1 ring-line">
        <CaseIllustration id={caseDef.illustration} className="block h-auto w-full" title={caseDef.title} />
      </figure>

      <section aria-labelledby="dor">
        {caseDef.inspiredBy && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <Tag tone="signal">Inspirado em {caseDef.inspiredBy.incident}</Tag>
          </div>
        )}
        <h2 id="dor" className="text-[13px] font-medium text-muted">
          {building ? "O pedido" : "O incidente"}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed">{prose(caseDef.story)}</p>
      </section>

      <section aria-labelledby="objetivo" className="rounded-2xl bg-bench px-4 py-3.5 ring-1 ring-line">
        <h2 id="objetivo" className="text-[13px] font-medium text-muted">
          Seu objetivo
        </h2>
        <p className="mt-1.5 text-[14.5px] leading-relaxed">{prose(caseDef.objective)}</p>
      </section>

      <section aria-labelledby="palpite">
        <div className="flex items-center gap-2">
          <NotebookPen className="size-4 text-muted" aria-hidden="true" />
          <h2 id="palpite" className="text-[14px] font-medium">
            Antes de mexer, seu palpite
          </h2>
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink/85">{prose(caseDef.predict)}</p>
        <textarea
          rows={2}
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          placeholder="Uma ou duas frases. Pode errar, você vai comparar no final."
          className="mt-2 w-full resize-y rounded-xl bg-paper px-3 py-2 text-[14px] ring-1 ring-line placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-signal"
        />
      </section>

      <Collapsible
        id="conceito"
        icon={<BookOpen className="size-4 text-muted" aria-hidden="true" />}
        title={caseDef.concept.title}
        openLabel="Ver conceito"
        defaultOpen={mode === "guiado"}
      >
        <p className="text-[14px] leading-relaxed text-ink/85">
          <InlineCode text={prose(caseDef.concept.body)} />
        </p>
        {(caseDef.concept.more || caseDef.concept.links.length > 0) && (
          <div className="mt-3 rounded-xl bg-bench px-3.5 py-3 ring-1 ring-line">
            <h3 className="text-[13px] font-medium text-muted">Para ir além</h3>
            {caseDef.concept.more && (
              <p className="mt-1 text-[14px] leading-relaxed">
                <InlineCode text={prose(caseDef.concept.more)} />
              </p>
            )}
            <SourceLinks sources={caseDef.concept.links} />
          </div>
        )}
      </Collapsible>

      <Collapsible
        id="ferramentas"
        icon={<Wrench className="size-4 text-muted" aria-hidden="true" />}
        title="Caixa de ferramentas"
        openLabel={`Ver ${caseDef.toolbox.length} comandos`}
        defaultOpen={mode === "guiado"}
      >
        <ul className="mt-2 divide-y divide-line rounded-xl ring-1 ring-line">
          {caseDef.toolbox.map((t) => (
            <li key={t.cmd} className="px-3.5 py-2.5">
              <div className="flex items-start gap-2">
                <code className="min-w-0 flex-1 font-mono text-[12.5px] text-ink">{t.cmd}</code>
                {pasteTarget && (
                  <button
                    type="button"
                    onClick={() => pasteToTerminal(t.cmd)}
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[11.5px] text-muted ring-1 ring-line hover:bg-bench hover:text-ink"
                    title={`Escrever no terminal de ${nodeName(pasteTarget)} sem apertar Enter`}
                  >
                    Colar
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-[13.5px] leading-snug text-ink/80">
                <InlineCode text={prose(t.what)} />
              </p>
            </li>
          ))}
        </ul>
      </Collapsible>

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

      {debrief && <Postmortem caseDef={caseDef} debrief={debrief} guess={guess} onPlayFlow={onPlayFlow} />}
    </div>
  );
}

interface PostmortemProps {
  caseDef: PublicCase;
  debrief: Debrief;
  guess: string;
  onPlayFlow?: () => void;
}

function Postmortem({ caseDef, debrief, guess, onPlayFlow }: PostmortemProps) {
  const ref = useRef<HTMLElement>(null);
  const building = caseDef.kind === "construir";
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  return (
    <section
      ref={ref}
      aria-labelledby="postmortem"
      className="animate-[rise_260ms_ease-out] rounded-2xl bg-paper px-4 py-4 shadow-card ring-2 ring-ok/40"
    >
      <div className="flex items-center gap-2">
        <CircleCheck className="size-5 text-ok" aria-hidden="true" />
        <h2 id="postmortem" className="text-[15px] font-semibold">
          {building ? "Funcionou. Agora a revisão." : "Resolvido. Agora o postmortem."}
        </h2>
      </div>

      {guess.trim() && (
        <div className="mt-3 rounded-xl bg-bench px-3.5 py-3 ring-1 ring-line">
          <h3 className="text-[13px] font-medium text-muted">Seu palpite no começo</h3>
          <p className="mt-1 whitespace-pre-line text-[14px] italic leading-relaxed">{guess.trim()}</p>
          <p className="mt-1.5 text-[13px] text-muted">Compare com o que aconteceu de verdade, logo abaixo.</p>
        </div>
      )}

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

      <h3 className="mt-4 text-[14px] font-medium">{building ? "Como as peças se encaixam" : "O que estava acontecendo"}</h3>
      <ol className="mt-2 space-y-2">
        {debrief.explanation.map((step, i) => (
          <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed">
            <span className="mt-[3px] grid size-5 shrink-0 place-items-center rounded-full bg-bench text-[11.5px] font-medium tabular-nums text-muted ring-1 ring-line">
              {i + 1}
            </span>
            <span>
              <InlineCode text={prose(step)} />
            </span>
          </li>
        ))}
      </ol>

      {debrief.mistakes.length > 0 && (
        <>
          <h3 className="mt-5 text-[14px] font-medium">{building ? "Atalhos que parecem funcionar" : "Tentativas comuns que não resolvem"}</h3>
          <ul className="mt-2 space-y-2">
            {debrief.mistakes.map((m) => (
              <li key={m.attempt} className="rounded-xl px-3.5 py-2.5 ring-1 ring-line">
                <p className="text-[13.5px] font-medium">
                  <InlineCode text={m.attempt} />
                </p>
                <p className="mt-0.5 text-[13.5px] leading-snug text-ink/80">
                  <InlineCode text={prose(m.why)} />
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="mt-5 text-[14px] font-medium">Com suas palavras</h3>
      <div className="mt-2 space-y-3">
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

      {debrief.whatTheyDid && (
        <div className="mt-4 rounded-xl bg-bench px-3.5 py-3 ring-1 ring-line">
          <h3 className="text-[13px] font-medium text-muted">{caseDef.inspiredBy ? "O que fizeram no caso real" : "Na vida real"}</h3>
          <p className="mt-1 text-[14px] leading-relaxed">
            <InlineCode text={prose(debrief.whatTheyDid)} />
          </p>
        </div>
      )}
      <SourceLinks sources={caseDef.inspiredBy?.sources ?? []} />
    </section>
  );
}

function SourceLinks({ sources }: { sources: { title: string; url: string }[] }) {
  if (sources.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1">
      {sources.map((s) => (
        <li key={s.url}>
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13.5px] text-signal hover:underline"
          >
            {s.title}
            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

interface CollapsibleProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  openLabel: string;
  defaultOpen: boolean;
  children: React.ReactNode;
}

function Collapsible({ id, icon, title, openLabel, defaultOpen, children }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section aria-labelledby={id}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={`${id}-corpo`}
        className="flex w-full items-center gap-2 rounded-lg text-left"
      >
        {icon}
        <h2 id={id} className="text-[14px] font-medium">
          {title}
        </h2>
        <span className="ml-auto inline-flex items-center gap-1 text-[13px] text-muted">
          {open ? "Esconder" : openLabel}
          <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </span>
      </button>
      {open && (
        <div id={`${id}-corpo`} className="mt-2 animate-[rise_180ms_ease-out]">
          {children}
        </div>
      )}
    </section>
  );
}

/** Texto que sobrevive a recarregar a página (fica só neste navegador). */
function useSavedText(key: string): [string, (v: string) => void] {
  const [value, setValue] = useState(() => prefs.get(key) ?? "");
  useEffect(() => {
    setValue(prefs.get(key) ?? "");
  }, [key]);
  const update = (v: string) => {
    setValue(v);
    prefs.set(key, v);
  };
  return [value, update];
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
