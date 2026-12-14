import type { CaseSummary, PublicLesson } from "@homelab/shared";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { LessonPlayer } from "../lesson/LessonPlayer";
import { ClayLoading } from "../components/ClayLoading";

export function LessonPage({ lessonId }: { lessonId: string }) {
  const [lesson, setLesson] = useState<PublicLesson | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.lesson(lessonId).then(setLesson, (e: Error) => setError(e.message));
    api.cases().then(setCases, () => undefined);
  }, [lessonId]);

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!lesson) return <ClayLoading label="Carregando a lição…" className="py-24" />;

  const practice = cases.find((c) => c.learn.includes(lesson.id));
  return (
    <LessonPlayer
      lessons={[lesson]}
      progressKey={`leitura:${lesson.id}`}
      header={
        <a href="#/aprender" className="mb-4 inline-flex items-center gap-1.5 px-2 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Todas as lições
        </a>
      }
      {...(practice
        ? { finish: { label: `Praticar: ${practice.title}`, onClick: () => (location.hash = `#/caso/${practice.id}`) } }
        : { finish: { label: "Voltar para as lições", onClick: () => (location.hash = "#/aprender") } })}
    />
  );
}
