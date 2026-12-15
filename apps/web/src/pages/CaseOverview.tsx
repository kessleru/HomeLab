import type { PublicCase, PublicLesson } from "@homelab/shared";
import { ArrowLeft, ArrowRight, BookOpen, Check, ExternalLink, FlaskConical } from "lucide-react";
import { CaseIllustration } from "../illustrations";
import { lessonProgress } from "../lesson/LessonPlayer";
import { areaName, levelName, prefs } from "../lib/labels";
import { Md } from "../lib/md";
import { Tag } from "../components/ui";
import { AreaIcon } from "../components/AreaIcon";

/**
 * Primeira tela de um caso: o problema contado com o desenho, o que precisa ser feito e o que ajuda saber
 * antes. Daqui a pessoa escolhe entre estudar as lições ou ir direto para o lab.
 */
export function CaseOverview({
  caseDef,
  lessons,
  onLessons,
  onLab,
}: {
  caseDef: PublicCase;
  lessons: PublicLesson[];
  onLessons: () => void;
  onLab: () => void;
}) {
  const progress = lessons.map((l) => lessonProgress(l.id, l.pages.length));
  const started = progress.some((p) => p > 0);
  const allDone = progress.length > 0 && progress.every((p) => p >= 1);

  return (
    <div className="mx-auto max-w-5xl px-8 pb-24 pt-8">
      <a href="#/casos" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Casos
      </a>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 pr-1 text-[13px] text-muted">
          <AreaIcon area={caseDef.area} size={32} />
          {areaName[caseDef.area]}
        </span>
        <Tag>{levelName[caseDef.level]}</Tag>
        {prefs.get(`resolvido:${caseDef.id}`) && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2.5 py-0.5 text-[12px] leading-snug text-ok">
            <Check className="size-3" aria-hidden="true" />
            Você já resolveu
          </span>
        )}
        {caseDef.inspiredBy && <Tag tone="signal">Inspirado em {caseDef.inspiredBy.incident}</Tag>}
      </div>
      <h1 className="mt-3 max-w-[30ch] text-[32px] font-semibold leading-tight tracking-[-0.02em]">{caseDef.title}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {/* A cena de massinha conta o problema; o desenho, logo depois da história, mostra a parte técnica.
              Fica solta no branco, sem caixa em volta, como o resto da arte do app. */}
          {caseDef.photo ? (
            <img
              src={`/casos/${caseDef.id}.webp`}
              alt={caseDef.photo.alt}
              width={1280}
              height={720}
              className="-mt-2 block aspect-video h-auto w-full mix-blend-multiply"
            />
          ) : null}

          <section aria-labelledby="o-que-aconteceu" className={caseDef.photo ? "mt-8" : ""}>
            <h2 id="o-que-aconteceu" className="text-[13px] font-medium text-muted">
              O que aconteceu
            </h2>
            <Md text={caseDef.story} className="mt-2 text-[16.5px] leading-relaxed" />
          </section>

          <figure className="mt-7 overflow-hidden rounded-2xl ring-1 ring-line">
            <CaseIllustration id={caseDef.illustration} className="block h-auto w-full" title={caseDef.title} />
          </figure>

          <section aria-labelledby="sua-parte" className="mt-7">
            <h2 id="sua-parte" className="text-[13px] font-medium text-muted">
              Sua parte
            </h2>
            <Md text={caseDef.objective} className="mt-2 text-[16px] leading-relaxed" />
          </section>

          <section aria-labelledby="pense" className="mt-7 rounded-2xl bg-bench px-5 py-4">
            <h2 id="pense" className="text-[13px] font-medium text-muted">
              Antes de mexer, pense
            </h2>
            <Md text={caseDef.predict} className="mt-1.5 text-[15.5px] leading-relaxed" />
          </section>

          {caseDef.inspiredBy && caseDef.inspiredBy.sources.length > 0 && (
            <p className="mt-8 text-[12.5px] text-muted">
              Baseado no relatório{" "}
              {caseDef.inspiredBy.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && ", "}
                  <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:text-ink hover:underline">
                    {s.title}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </span>
              ))}
              .
            </p>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl bg-paper p-5 shadow-card ring-1 ring-line">
            {lessons.length > 0 ? (
              <>
                <h2 className="text-[15px] font-semibold">O que ajuda saber</h2>
                <ol className="mt-3 space-y-3">
                  {lessons.map((l, i) => (
                    <li key={l.id} className="flex gap-3">
                      <span
                        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-medium ${
                          progress[i]! >= 1 ? "bg-ok/15 text-ok" : "bg-bench text-muted ring-1 ring-line"
                        }`}
                        aria-label={progress[i]! >= 1 ? "Lição feita" : undefined}
                      >
                        {progress[i]! >= 1 ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                      </span>
                      <span className="min-w-0">
                        <a href={`#/aprender/${l.id}`} className="text-[14px] font-medium leading-snug hover:text-signal">
                          {l.title}
                        </a>
                        <span className="mt-0.5 block text-[13px] leading-snug text-muted">{l.summary}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  onClick={onLessons}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-paper transition-colors hover:bg-ink/85"
                >
                  <BookOpen className="size-4" aria-hidden="true" />
                  {allDone ? "Rever as lições" : started ? "Continuar as lições" : "Começar pelas lições"}
                </button>
                <button
                  type="button"
                  onClick={onLab}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium text-ink ring-1 ring-line transition-colors hover:bg-bench"
                >
                  <FlaskConical className="size-4" aria-hidden="true" />
                  Ir direto para o lab
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onLab}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-paper transition-colors hover:bg-ink/85"
              >
                Ir para o lab
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
