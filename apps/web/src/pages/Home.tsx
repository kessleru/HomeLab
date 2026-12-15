import { useEffect, useState, type ReactNode } from "react";
import { AREAS, missionLevelName, type CaseSummary, type LessonSummary, type PublicMission } from "@homelab/shared";
import { ArrowRight, Check, Flag } from "lucide-react";
import { api } from "../api";
import { PixelHero } from "../components/PixelHero";
import { AreaIcon } from "../components/AreaIcon";
import { areaName, levelName, prefs } from "../lib/labels";
import { stepState } from "../lib/challengeProgress";
import { Chips } from "./MissionView";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const MINUTES = { 1: 10, 2: 20, 3: 30 } as const;

/**
 * O início junta os tipos de conteúdo do app, um bloco por tipo. Um tipo novo (projetos, simulados) entra como
 * mais um item da lista `sections`, com o mesmo cabeçalho e o link para ver tudo.
 */
export function Home() {
  const [missions, setMissions] = useState<PublicMission[] | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [cases, setCases] = useState<CaseSummary[]>([]);

  useEffect(() => {
    api.missionsToday().then(setMissions, () => setMissions([]));
    api.lessons().then(setLessons, () => undefined);
    api.cases().then(setCases, () => undefined);
  }, []);

  const sections: { id: string; title: string; aside?: ReactNode; body: ReactNode }[] = [
    {
      id: "desafio",
      title: "Desafio do dia",
      aside: <span className="text-[13.5px] text-muted first-letter:uppercase">{dateFmt.format(new Date())}</span>,
      body: <DailyMissions missions={missions} />,
    },
    {
      id: "licoes",
      title: "Lições",
      aside: <SeeAll href="#/aprender">Todas as lições</SeeAll>,
      body: <LessonsBlock lessons={lessons} />,
    },
    {
      id: "casos",
      title: "Casos",
      aside: <SeeAll href="#/casos">Todos os casos</SeeAll>,
      body: <CasesBlock cases={cases} />,
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1080px] px-10 pb-20">
        <section aria-labelledby="hero-titulo" className="pt-12">
          <h1 id="hero-titulo" className="sr-only">HomeLab</h1>
          <PixelHero className="mx-auto w-full max-w-[520px]" />
        </section>
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`sec-${s.id}`} className="mt-12">
            <div className="mb-4 flex items-end justify-between gap-4">
              <h2 id={`sec-${s.id}`} className="text-[24px] font-semibold tracking-[-0.02em]">
                {s.title}
              </h2>
              {s.aside}
            </div>
            {s.body}
          </section>
        ))}
      </div>
    </div>
  );
}

function SeeAll({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="inline-flex items-center gap-1 text-[13.5px] text-muted hover:text-ink">
      {children}
      <ArrowRight className="size-3.5" aria-hidden="true" />
    </a>
  );
}

function DailyMissions({ missions }: { missions: PublicMission[] | null }) {
  if (!missions) return <div className="h-[268px] animate-pulse rounded-[22px] bg-bench" />;
  return (
    <div className="grid gap-3.5 rounded-[22px] bg-ink p-5 text-white md:grid-cols-3">
      {missions.map((m) => {
        const states = m.steps.map((s) => stepState(m.id, s.id));
        const done = states.filter(Boolean).length;
        const commands = [...new Set(m.steps.flatMap((s) => s.challenge.commands.slice(0, 1)))].slice(0, 4);
        const first = m.steps[0]!.challenge;
        return (
          <a
            key={m.id}
            href={`#/desafio/${m.level}`}
            className="group flex flex-col rounded-2xl bg-[#1b1e25] p-4 ring-1 ring-white/5 transition hover:ring-white/20"
          >
            <span className="flex justify-between text-[12px] font-semibold text-[#9fb6ff]">
              <span>{missionLevelName[m.level]}</span>
              <span>~{MINUTES[m.level]} min</span>
            </span>
            <span className="mt-2 text-[16.5px] font-semibold leading-snug">{first.title}</span>
            <span className="mt-1 text-[13px] text-white/60">
              e mais {m.steps.length - 1} {m.steps.length - 1 === 1 ? "passo" : "passos"}
            </span>
            <span className="mt-3 flex gap-1.5" aria-label={`${done} de ${m.steps.length} flags`}>
              {states.map((s, i) => (
                <span key={i} className={`grid size-[26px] place-items-center rounded-lg ${s ? "bg-signal text-white" : "bg-white/10 text-white/40"}`}>
                  {s ? <Check className="size-3.5" aria-hidden="true" /> : <Flag className="size-3" aria-hidden="true" />}
                </span>
              ))}
            </span>
            <span className="mt-3">
              <Chips items={commands} dark />
            </span>
            <span
              className={`mt-auto inline-flex self-start rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
                done > 0 && done < m.steps.length ? "bg-signal text-white" : "bg-white text-ink group-hover:bg-white/90"
              } mt-4`}
            >
              {done === m.steps.length ? "Rever" : done > 0 ? `Continuar, ${done} de ${m.steps.length}` : "Começar"}
            </span>
          </a>
        );
      })}
    </div>
  );
}

function LessonsBlock({ lessons }: { lessons: LessonSummary[] }) {
  const lastId = prefs.get("ultima-leitura");
  const last = lessons.find((l) => l.id === lastId) ?? lessons[0];
  const page = last ? Number(prefs.get(`leitura:${last.id}:pagina`) ?? 0) : 0;
  const areas = AREAS.filter((a) => lessons.some((l) => l.area === a));
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      {last && (
        <a
          href={`#/aprender/${last.id}`}
          className="flex items-center gap-4 rounded-[18px] bg-paper p-5 shadow-card ring-1 ring-line transition hover:ring-ink/25"
        >
          <AreaIcon area={last.area} size={64} />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] text-muted">{lastId ? "Continuar" : "Comece por aqui"}</span>
            <span className="mt-0.5 block text-[16.5px] font-semibold">{last.title}</span>
            <span className="mt-0.5 block text-[13px] text-muted">
              Página {page + 1} de {last.pageCount}, {levelName[last.level].toLowerCase()}
            </span>
            <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-bench ring-1 ring-line">
              <span className="block h-full rounded-full bg-ink" style={{ width: `${((page + (lastId ? 1 : 0)) / last.pageCount) * 100}%` }} />
            </span>
          </span>
        </a>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {areas.map((a) => {
          const n = lessons.filter((l) => l.area === a).length;
          return (
            <a
              key={a}
              href="#/aprender"
              className="flex items-center gap-2.5 rounded-[14px] bg-paper px-3 py-2.5 ring-1 ring-line transition hover:ring-ink/25"
            >
              <AreaIcon area={a} size={32} />
              <span>
                <span className="block text-[13.5px] font-semibold">{areaName[a]}</span>
                <span className="block text-[11.5px] text-muted">{n === 1 ? "1 lição" : `${n} lições`}</span>
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function CasesBlock({ cases }: { cases: CaseSummary[] }) {
  // Três casos em destaque, que mudam com o dia, preferindo os que a pessoa ainda não resolveu.
  const day = Math.floor(Date.now() / 86_400_000);
  const open = cases.filter((c) => !prefs.get(`resolvido:${c.id}`));
  const pool = open.length >= 3 ? open : cases;
  const picks = pool.length ? [0, 1, 2].map((i) => pool[(day + i * 5) % pool.length]!).filter((c, i, a) => a.indexOf(c) === i) : [];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {picks.map((c) => (
        <a key={c.id} href={`#/caso/${c.id}`} className="overflow-hidden rounded-[18px] bg-paper ring-1 ring-line transition hover:ring-ink/25">
          <img src={`/casos/${c.id}.webp`} alt="" className="h-[150px] w-full object-cover mix-blend-multiply" loading="lazy" />
          <span className="block px-4 pb-4 pt-3">
            <span className="block text-[14.5px] font-semibold leading-snug">{c.title}</span>
            <span className="mt-1 block text-[12px] text-muted">
              {areaName[c.area]}, {levelName[c.level].toLowerCase()}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
