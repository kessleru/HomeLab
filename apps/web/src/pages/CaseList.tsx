import { useEffect, useMemo, useState } from "react";
import { AREAS, LEVELS, type Area, type CaseSummary, type Kind, type Level } from "@homelab/shared";
import { Clock } from "lucide-react";
import { api } from "../api";
import { areaName, levelName, prose } from "../lib/labels";
import { CaseIllustration } from "../illustrations";
import { Segmented, Tag } from "../components/ui";

export function CaseList() {
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [area, setArea] = useState<Area | "todas">("todas");
  const [level, setLevel] = useState<Level | "todos">("todos");
  const [kind, setKind] = useState<Kind | "todos">("todos");

  useEffect(() => {
    api.cases().then(setCases).catch((e: Error) => setError(e.message));
  }, []);

  const visible = useMemo(
    () => (cases ?? []).filter((c) =>
        (area === "todas" || c.area === area) &&
        (level === "todos" || c.level === level) &&
        (kind === "todos" || c.kind === kind),
    ),
    [cases, area, level, kind],
  );
  const areasInUse = AREAS.filter((a) => cases?.some((c) => c.area === a));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-8 pb-24 pt-12">
        <div className="flex items-end justify-between gap-8">
          <div>
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em]">Casos</h1>
            <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-muted">
              Cada caso sobe uma rede real na sua máquina. Você investiga pelo terminal e o app confere a solução item por item.
            </p>
          </div>
          {cases && (
            <p className="shrink-0 text-[13px] text-muted">
              {visible.length} de {cases.length} casos
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Segmented
            label="Área"
            showLabel
            value={area}
            options={[["todas", "Todas"], ...areasInUse.map((a): [string, string] => [a, areaName[a]])]}
            onChange={(v) => setArea(v as Area | "todas")}
          />
          <Segmented
            label="Nível"
            showLabel
            value={level}
            options={[["todos", "Todos"], ...LEVELS.map((l): [string, string] => [l, levelName[l]])]}
            onChange={(v) => setLevel(v as Level | "todos")}
          />
          <Segmented
            label="Tipo"
            showLabel
            value={kind}
            options={[
              ["todos", "Todos"],
              ["consertar", "Consertar"],
              ["construir", "Construir do zero"],
            ]}
            onChange={(v) => setKind(v as Kind | "todos")}
          />
        </div>

        {error && <p className="mt-8 text-sm text-fail">Não consegui carregar os casos: {error}</p>}
        {!cases && !error && <p className="mt-8 text-sm text-muted">Carregando casos…</p>}

        <ol className="mt-6 grid grid-cols-2 gap-4">
          {visible.map((c) => (
            <li key={c.id}>
              <a
                href={`#/caso/${c.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-paper shadow-card ring-1 ring-line transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-device hover:ring-ink/15"
              >
                <div className="border-b border-line">
                  <CaseIllustration id={c.illustration} className="block h-auto w-full" />
                </div>
                <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-[17px] font-medium leading-snug tracking-[-0.01em] group-hover:text-signal">{c.title}</h2>
                    <span className="mt-0.5 flex shrink-0 items-center gap-1 text-[13px] text-muted">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {c.minutes} min
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-muted">{prose(c.story)}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    <Tag>{levelName[c.level]}</Tag>
                    <Tag>{areaName[c.area]}</Tag>
                    {c.kind === "construir" && <Tag>Construir do zero</Tag>}
                    {c.inspiredBy ? (
                      <Tag tone="signal">Inspirado em {c.inspiredBy.incident}</Tag>
                    ) : (
                      c.kind === "consertar" && <Tag>Problema comum</Tag>
                    )}
                  </div>
                </div>
              </a>
            </li>
          ))}
        </ol>
        {cases && visible.length === 0 && (
          <p className="mt-6 text-sm text-muted">Nenhum caso com esses filtros ainda. Tente outra área ou nível.</p>
        )}
      </div>
    </div>
  );
}
