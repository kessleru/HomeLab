import { useEffect, useMemo, useState } from "react";
import { AREAS, LEVELS, type Area, type CaseSummary, type Level } from "@homelab/shared";
import { BookOpen, Check } from "lucide-react";
import { PixelHero } from "../components/PixelHero";
import { AreaIcon } from "../components/AreaIcon";
import { Shell } from "../components/Shell";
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
    <Shell active="casos">
      <section aria-labelledby="hero-titulo" className="mx-auto max-w-5xl px-8 pt-10">
        <h1 id="hero-titulo" className="sr-only">HomeLab</h1>
        <PixelHero className="w-full" />
        <img
          src="/arte/fileira.webp"
          alt="Personagens de massinha da infraestrutura em fila: servidor, roteador, terminal, nuvem, banco de dados, firewall e antena, ligados por cabos"
          width={1781}
          height={373}
          className="mx-auto mt-8 block h-auto w-full max-w-[880px] mix-blend-multiply"
        />
        <div className="mt-8 flex justify-center">
          <a
            href="#/aprender/ip-e-rede"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-paper transition-colors hover:bg-ink/85"
          >
            <BookOpen className="size-4" aria-hidden="true" />
            Começar pela primeira lição
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-8 pb-24 pt-14">
        <h2 id="casos" className="scroll-mt-6 text-[26px] font-semibold leading-tight tracking-[-0.02em]">
          Casos
        </h2>

        {/* As áreas são o filtro: clicar numa mostra só os casos dela, clicar de novo mostra todos. */}
        <div role="group" aria-label="Área" className="mt-6 grid grid-cols-3 gap-3">
          {areasInUse.map((a) => {
            const on = area === a;
            return (
              <button
                key={a}
                type="button"
                aria-pressed={on}
                onClick={() => setArea(on ? "todas" : a)}
                className={`flex items-center gap-3.5 rounded-2xl p-3.5 text-left transition-colors ${
                  on ? "bg-paper ring-2 ring-signal" : "bg-bench hover:bg-frame"
                }`}
              >
                <AreaIcon area={a} size={52} />
                <span className="text-[15px] font-medium">{areaName[a]}</span>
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
        {!cases && !error && <p className="mt-8 text-sm text-muted">Carregando casos…</p>}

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
    </Shell>
  );
}
