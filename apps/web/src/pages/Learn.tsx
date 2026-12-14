import type { Area, CaseSummary, LessonSummary } from "@homelab/shared";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { lessonProgress } from "../lesson/LessonPlayer";
import { areaName, levelName } from "../lib/labels";

const AREA_ORDER: Area[] = ["redes", "linux", "web", "deploy", "nuvem", "arquitetura"];

/** Trilha de fundamentos: lições agrupadas por área, na ordem dos arquivos. */
export function Learn() {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.lessons().then(setLessons, (e: Error) => setError(e.message));
    api.cases().then(setCases, () => undefined);
  }, []);

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!lessons) return <p className="p-8 text-muted">Carregando lições...</p>;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-6 pb-16 pt-10">
        <h1 className="text-[28px] font-semibold tracking-[-0.02em]">Aprender</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/75">
          Leituras curtas, com desenho animado e terminal, para chegar no lab sabendo o que procurar. Cada caso indica quais lições
          ajudam antes dele.
        </p>
        {AREA_ORDER.filter((a) => lessons.some((l) => l.area === a)).map((area) => (
          <section key={area} className="mt-10">
            <h2 className="text-[17px] font-semibold">{areaName[area]}</h2>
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
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-[15.5px] font-semibold leading-snug">{l.title}</h3>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] text-muted">
                            <Clock className="size-3.5" aria-hidden="true" />
                            {l.minutes} min
                          </span>
                        </div>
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
