import { useEffect, useState } from "react";
import { CHALLENGE_THEMES, challengeThemeName, dailyChallenge, dayKey, type PublicChallenge } from "@homelab/shared";
import { ArrowLeft, Check, Flag, Play } from "lucide-react";
import { api } from "../api";
import { AreaIcon } from "../components/AreaIcon";
import { ClayLoading } from "../components/ClayLoading";
import { Md } from "../lib/md";
import { flagCount, solvedAt } from "../lib/challengeProgress";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });

export function Level({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="flex gap-[3px]" aria-label={["", "fácil", "médio", "difícil"][level]}>
      {[1, 2, 3].map((i) => (
        <i key={i} className={`block size-1.5 rounded-[2px] ${i <= level ? "bg-ink" : "bg-line"}`} />
      ))}
    </span>
  );
}

export function Chips({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.map((c) => (
        <code
          key={c}
          className={`rounded-md px-1.5 py-0.5 font-mono text-[11.5px] ${dark ? "bg-white/10 text-white/90" : "bg-bench text-ink ring-1 ring-line"}`}
        >
          {c}
        </code>
      ))}
    </span>
  );
}

/** A aba de desafios: o desafio do dia em destaque e todos os outros por tema. */
export function Challenges() {
  const [list, setList] = useState<PublicChallenge[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.challenges().then(setList, (e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!list) return <ClayLoading label="Carregando os desafios…" className="py-24" />;

  const today = dailyChallenge(list, dayKey());
  const flags = flagCount(list.map((c) => c.id));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-8 pb-20 pt-8">
        <a href="#/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Início
        </a>
        <div className="mt-3 flex items-end justify-between gap-4">
          <h1 className="flex items-center gap-3 text-[28px] font-semibold tracking-[-0.02em]">
            <AreaIcon area="linux" size={40} />
            Desafios de Linux
          </h1>
          <p className="text-right">
            <span className="block text-[22px] font-semibold leading-none">{flags}</span>
            <span className="text-[12px] text-muted">{flags === 1 ? "flag" : "flags"}</span>
          </p>
        </div>

        {today && (
          <section className="mt-6 rounded-[18px] bg-ink px-6 py-6 text-white">
            <p className="text-[12px] font-semibold text-[#9fb6ff]">Desafio do dia, {dateFmt.format(new Date())}</p>
            <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.01em]">{today.title}</h2>
            <Md text={today.story} className="mt-2 max-w-[640px] text-[14.5px] leading-relaxed text-white/75" />
            <div className="mt-4">
              <Chips items={today.commands} dark />
            </div>
            <a
              href={`#/desafios/${today.id}`}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-signal/90"
            >
              {solvedAt(today.id) ? <Check className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              {solvedAt(today.id) ? "Resolvido. Jogar de novo" : "Começar o desafio"}
            </a>
          </section>
        )}

        <div className="mt-8 grid gap-x-4 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
          {CHALLENGE_THEMES.filter((t) => list.some((c) => c.theme === t)).map((t) => (
            <section key={t}>
              <h3 className="mb-2 text-[14px] font-semibold text-muted">{challengeThemeName[t]}</h3>
              <ul className="grid gap-2">
                {list
                  .filter((c) => c.theme === t)
                  .sort((a, b) => a.level - b.level)
                  .map((c) => {
                    const done = solvedAt(c.id);
                    return (
                      <li key={c.id}>
                        <a
                          href={`#/desafios/${c.id}`}
                          className="flex items-center justify-between gap-3 rounded-[14px] bg-paper px-3.5 py-3 shadow-card ring-1 ring-line transition hover:ring-ink/25"
                        >
                          <span className="min-w-0">
                            <span className="block text-[14px] font-semibold leading-snug">{c.title}</span>
                            <span className="mt-1.5 block">
                              <Chips items={c.commands.slice(0, 3)} />
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2.5">
                            <Level level={c.level} />
                            {done ? (
                              <span className="grid size-[22px] place-items-center rounded-full bg-ink text-white" aria-label="resolvido">
                                <Check className="size-3" aria-hidden="true" />
                              </span>
                            ) : (
                              <span className="grid size-[22px] place-items-center rounded-full ring-[1.5px] ring-line" aria-label="não resolvido">
                                <Flag className="size-3 text-ink/70" aria-hidden="true" />
                              </span>
                            )}
                          </span>
                        </a>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
