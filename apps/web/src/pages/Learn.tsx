import type { Area, CaseSummary, LessonSummary } from "@homelab/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import { lessonProgress } from "../lesson/LessonPlayer";
import { areaName, hasLessonProgress, levelName, resetLessonProgress } from "../lib/labels";
import { AreaIcon } from "../components/AreaIcon";
import { ClayLoading } from "../components/ClayLoading";
import { ArrowLeft, RotateCcw } from "lucide-react";

const AREA_ORDER: Area[] = ["redes", "linux", "web", "deploy", "nuvem", "arquitetura"];

/** Trilha de fundamentos: lições agrupadas por área, na ordem dos arquivos. */
export function Learn() {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Muda depois de recomeçar, para as barras de progresso lerem o armazenamento de novo.
  const [, setResets] = useState(0);

  useEffect(() => {
    api.lessons().then(setLessons, (e: Error) => setError(e.message));
    api.cases().then(setCases, () => undefined);
  }, []);

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!lessons) return <ClayLoading label="Carregando as lições…" className="py-24" />;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-8 pb-16 pt-10">
        <a href="#/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Início
        </a>
        <div className="mt-4 flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">Aprender</h1>
          {hasLessonProgress() && <ResetLessons onReset={() => setResets((n) => n + 1)} />}
        </div>
        {AREA_ORDER.filter((a) => lessons.some((l) => l.area === a)).map((area) => (
          <section key={area} className="mt-10">
            <h2 className="flex items-center gap-3 text-[17px] font-semibold">
              <AreaIcon area={area} size={36} />
              {areaName[area]}
            </h2>
            <ol className="mt-3 grid gap-3 md:grid-cols-2">
              {lessons
                .filter((l) => l.area === area)
                .map((l) => {
                  const progress = lessonProgress(l.id, l.pageCount);
                  const usedBy = cases.filter((c) => c.learn.includes(l.id));
                  return (
                    <li key={l.id}>
                      <a
                        href={`#/aprender/${l.id}`}
                        className="block h-full rounded-2xl bg-paper px-4 py-4 shadow-card ring-1 ring-line transition hover:ring-ink/25"
                      >
                        <h3 className="text-[15.5px] font-semibold leading-snug">{l.title}</h3>
                        <p className="mt-1.5 text-[14px] leading-relaxed text-ink/75">{l.summary}</p>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bench ring-1 ring-line">
                            <div className="h-full rounded-full bg-ink transition-[width]" style={{ width: `${progress * 100}%` }} />
                          </div>
                          <span className="text-[12px] text-muted">
                            {progress === 1 ? "Lida" : progress > 0 ? "Em andamento" : `${l.pageCount} páginas`}
                          </span>
                        </div>
                        <p className="mt-2 text-[12.5px] text-muted">
                          {levelName[l.level]}
                          {usedBy.length > 0 && `, usada em ${usedBy.length === 1 ? "1 caso" : `${usedBy.length} casos`}`}
                        </p>
                      </a>
                    </li>
                  );
                })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Recomeçar pede confirmação no próprio lugar: apagar o progresso sem querer não tem volta. */
function ResetLessons({ onReset }: { onReset: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-muted ring-1 ring-line transition hover:text-ink hover:ring-ink/25"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Recomeçar as lições
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-label="Recomeçar as lições" className="flex items-center gap-2 text-[13px]">
      <span className="text-ink/75">Apagar as páginas lidas? Casos resolvidos continuam.</span>
      <button
        type="button"
        autoFocus
        onClick={() => {
          resetLessonProgress();
          setAsking(false);
          onReset();
        }}
        className="rounded-full bg-fail px-3 py-1.5 font-medium text-white transition hover:bg-fail/90"
      >
        Apagar
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="rounded-full px-3 py-1.5 text-muted ring-1 ring-line transition hover:text-ink"
      >
        Cancelar
      </button>
    </div>
  );
}
