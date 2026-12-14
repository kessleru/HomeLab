import { useEffect, useMemo, useState } from "react";
import { AREAS, LEVELS, type Area, type CaseSummary, type Level } from "@homelab/shared";
import { BookOpen, Check, Library } from "lucide-react";
import { PixelHero } from "../components/PixelHero";
import { AreaIcon } from "../components/AreaIcon";
import { ClayLoading } from "../components/ClayLoading";
import { api } from "../api";
import { areaName, levelName, prose } from "../lib/labels";
import { Segmented, Tag } from "../components/ui";
import { prefs } from "../lib/labels";

export function CaseList() {
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [area, setArea] = useState<Area | "todas">("todas");
  const [level, setLevel] = useState<Level | "todos">("todos");

  useEffect(() => {
    api.cases().then(setCases).catch((e: Error) => setError(e.message));
  }, []);

  const visible = useMemo(
    () => (cases ?? []).filter((c) =>
        (area === "todas" || c.area === area) &&
        (level === "todos" || c.level === level),
    ),
    [cases, area, level],
  );
  const areasInUse = AREAS.filter((a) => cases?.some((c) => c.area === a));

  return (
    <div className="h-full overflow-y-auto">
      <section aria-labelledby="hero-titulo" className="mx-auto max-w-5xl px-8 pt-12">
        <h1 id="hero-titulo" className="sr-only">HomeLab</h1>
        <PixelHero className="mx-auto w-full max-w-[600px]" />
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <a
            href="#/aprender/ip-e-rede"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-paper transition-colors hover:bg-ink/85"
          >
            <BookOpen className="size-4" aria-hidden="true" />
            Começar pela primeira lição
          </a>
          <a
            href="#/aprender"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium text-ink ring-1 ring-line transition-colors hover:bg-bench"
          >
            <Library className="size-4" aria-hidden="true" />
            Todas as lições
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-8 pb-24 pt-12">
        {/* Os personagens de mãos dadas ficam ao lado do título, com os pés encostando nas áreas:
            enfeitam sem ocupar uma faixa de altura só para eles. */}
        <div className="flex items-end justify-between gap-6">
          <h2 id="casos" className="mb-3 scroll-mt-6 text-[26px] font-semibold leading-tight tracking-[-0.02em]">
            Casos
          </h2>
          <img
            src="/arte/separador.webp"
            alt=""
            width={1874}
            height={252}
            className="relative z-[1] -mb-2 h-auto w-[400px] max-w-[55%] mix-blend-multiply"
          />
        </div>

        {/* As áreas são o filtro: clicar numa mostra só os casos dela, clicar de novo mostra todos. */}
        <div role="group" aria-label="Área" className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
          {areasInUse.map((a) => {
            const on = area === a;
            return (
              <button
                key={a}
                type="button"
                aria-pressed={on}
                onClick={() => setArea(on ? "todas" : a)}
                className={`flex min-h-[56px] items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left text-[14px] font-medium transition-colors ${
                  on ? "bg-paper ring-2 ring-signal" : "bg-bench hover:bg-frame"
                }`}
              >
                <AreaIcon area={a} size={36} />
                <span className="truncate">{areaName[a]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <Segmented
            label="Nível"
            showLabel
            value={level}
            options={[["todos", "Todos"], ...LEVELS.map((l): [string, string] => [l, levelName[l]])]}
            onChange={(v) => setLevel(v as Level | "todos")}
          />
        </div>

        {error && <p className="mt-8 text-sm text-fail">Não consegui carregar os casos: {error}</p>}
        {!cases && !error && <ClayLoading label="Carregando os casos…" className="mt-12" />}
        <ol className="mt-6 grid grid-cols-2 gap-4">
          {visible.map((c) => (
            <li key={c.id}>
              <a
                href={`#/caso/${c.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-paper shadow-card ring-1 ring-line transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-device hover:ring-ink/15"
              >
                <img src={`/casos/${c.id}.webp`} alt="" width={1280} height={720} loading="lazy" className="block aspect-video h-auto w-full mix-blend-multiply" />
                <div className="flex flex-1 flex-col px-5 pb-5 pt-1">
                  <h3 className="text-[17px] font-medium leading-snug tracking-[-0.01em] group-hover:text-signal">{c.title}</h3>
                  <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-muted">{prose(c.story)}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
                    <span className="inline-flex items-center gap-1.5 pr-1 text-[12.5px] text-muted">
                      <AreaIcon area={c.area} size={22} />
                      {areaName[c.area]}
                    </span>
                    <Tag>{levelName[c.level]}</Tag>
                    {prefs.get(`resolvido:${c.id}`) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2.5 py-0.5 text-[12px] leading-snug text-ok">
                        <Check className="size-3" aria-hidden="true" />
                        Resolvido
                      </span>
                    )}
                    {c.inspiredBy && <Tag tone="signal">Inspirado em {c.inspiredBy.incident}</Tag>}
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
