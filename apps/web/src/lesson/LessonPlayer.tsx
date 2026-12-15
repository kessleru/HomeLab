import type { PublicBlock, PublicLesson } from "@homelab/shared";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Inline, Md } from "../lib/md";
import { prefs } from "../lib/labels";
import { SceneView } from "../scene/SceneView";
import { TerminalReplay } from "./TerminalReplay";
import { BitsWidget, MaskWidget, PermissionsWidget, SubnetWidget } from "./widgets";
import {
  PracticeDock,
  PracticeProvider,
  TryBlockView,
  usePractice,
} from "./Practice";

/** Um bloco de lição. É o único lugar que sabe transformar cada tipo de bloco em tela. */
export function BlockView({ block }: { block: PublicBlock }) {
  switch (block.type) {
    case "text":
      return (
        <Md
          text={block.md}
          className="text-[15.5px] leading-[1.7] text-ink/90"
        />
      );
    case "note":
      return <Note tone={block.tone} md={block.md} />;
    case "scene":
      return (
        <SceneView
          scene={block.scene}
          {...(block.caption ? { caption: block.caption } : {})}
        />
      );
    case "terminal":
      return (
        <TerminalReplay
          host={block.host}
          user={block.user}
          lines={block.lines}
          {...(block.caption ? { caption: block.caption } : {})}
        />
      );
    case "table":
      return (
        <figure className="overflow-x-auto rounded-2xl ring-1 ring-line">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-bench text-muted">
              <tr>
                {block.head.map((h) => (
                  <th key={h} className="px-3.5 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-t border-line align-top">
                  {row.map((cell, j) => (
                    <td key={j} className="px-3.5 py-2 leading-snug">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {block.caption && (
            <figcaption className="border-t border-line px-3.5 py-2 text-[12.5px] text-muted">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    case "try":
      return <TryBlockView block={block} />;
    case "widget": {
      const W =
        block.widget === "sub-rede"
          ? SubnetWidget
          : block.widget === "mascara"
            ? MaskWidget
            : block.widget === "bits"
              ? BitsWidget
              : PermissionsWidget;
      return (
        <figure>
          <W />
          {block.caption && (
            <figcaption className="mt-2 text-[12.5px] text-muted">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }
  }
}

const NOTE_STYLE = {
  dica: {
    icon: Lightbulb,
    label: "Dica",
    cls: "bg-signal/5 ring-signal/20",
    iconCls: "text-signal",
  },
  cuidado: {
    icon: TriangleAlert,
    label: "Cuidado",
    cls: "bg-[#FFF8E6] ring-[#F5D48A]",
    iconCls: "text-[#B7791F]",
  },
  "na-pratica": {
    icon: Wrench,
    label: "Na prática",
    cls: "bg-bench ring-line",
    iconCls: "text-ink",
  },
} as const;

function Note({ tone, md }: { tone: keyof typeof NOTE_STYLE; md: string }) {
  const s = NOTE_STYLE[tone];
  const Icon = s.icon;
  return (
    <aside className={`flex gap-3 rounded-2xl px-4 py-3 ring-1 ${s.cls}`}>
      <Icon
        className={`mt-0.5 size-4 shrink-0 ${s.iconCls}`}
        aria-hidden="true"
      />
      <div className="min-w-0 text-[14.5px] leading-relaxed">
        <p className="text-[12.5px] font-semibold text-ink/70">{s.label}</p>
        <Md text={md} />
      </div>
    </aside>
  );
}

interface FlatPage {
  lesson: PublicLesson;
  pageIndex: number;
  key: string;
}

interface Props {
  lessons: PublicLesson[];
  /** Chave para lembrar onde a pessoa parou. */
  progressKey: string;
  /** Botão da última página (ex.: ir para o lab). */
  finish?: { label: string; onClick: () => void };
  /** Algo para mostrar no topo da coluna de páginas (ex.: título do caso). */
  header?: ReactNode;
}

/**
 * Leitura guiada: uma página por vez, com a lista de páginas ao lado.
 * Setas do teclado também passam de página. Guarda a página e o que já foi visto neste navegador.
 */
export function LessonPlayer({ lessons, progressKey, finish, header }: Props) {
  const pages: FlatPage[] = useMemo(
    () =>
      lessons.flatMap((lesson) =>
        lesson.pages.map((_, pageIndex) => ({
          lesson,
          pageIndex,
          key: `${lesson.id}:${pageIndex}`,
        })),
      ),
    [lessons],
  );
  const [index, setIndex] = useState(() =>
    Math.min(Number(prefs.get(`${progressKey}:pagina`) ?? 0), pages.length - 1),
  );
  const [seen, setSeen] = useState<Set<string>>(
    () =>
      new Set(
        (prefs.get(`${progressKey}:vistas`) ?? "").split(",").filter(Boolean),
      ),
  );
  const mainRef = useRef<HTMLDivElement>(null);
  const current = pages[index]!;
  const page = current.lesson.pages[current.pageIndex]!;
  const practice = usePractice(
    current.lesson.practice ? current.lesson : undefined,
  );

  useEffect(() => {
    prefs.set(`${progressKey}:pagina`, String(index));
    // A home mostra "continuar" a partir da última lição aberta.
    if (progressKey.startsWith("leitura:")) prefs.set("ultima-leitura", progressKey.slice("leitura:".length));
    setSeen((s) => {
      if (s.has(current.key)) return s;
      const next = new Set(s).add(current.key);
      prefs.set(`${progressKey}:vistas`, [...next].join(","));
      markLessonPage(current.lesson.id, current.pageIndex);
      return next;
    });
    mainRef.current?.scrollTo({ top: 0 });
  }, [index, current, progressKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (e.key === "ArrowRight")
        setIndex((i) => Math.min(i + 1, pages.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pages.length]);

  const prev = index > 0 ? pages[index - 1] : undefined;
  const next = index < pages.length - 1 ? pages[index + 1] : undefined;
  const titleOf = (p: FlatPage) => p.lesson.pages[p.pageIndex]!.title;

  return (
    <PracticeProvider value={practice}>
      <div className="flex h-full min-h-0">
        <nav
          aria-label="Páginas"
          className="hidden w-72 shrink-0 overflow-y-auto border-r border-line bg-bench/50 px-3 py-5 lg:block"
        >
          {header}
          {lessons.map((lesson) => (
            <div key={lesson.id} className="mb-5">
              <p className="px-2 text-[12.5px] font-semibold text-muted">
                {lesson.title}
              </p>
              <ol className="mt-1.5 space-y-0.5">
                {lesson.pages.map((p, pi) => {
                  const flat = pages.findIndex(
                    (f) => f.lesson.id === lesson.id && f.pageIndex === pi,
                  );
                  const active = flat === index;
                  const done = seen.has(`${lesson.id}:${pi}`);
                  return (
                    <li key={pi}>
                      <button
                        type="button"
                        onClick={() => setIndex(flat)}
                        aria-current={active ? "step" : undefined}
                        className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] leading-snug transition ${
                          active
                            ? "bg-paper font-medium text-ink shadow-card ring-1 ring-line"
                            : "text-ink/75 hover:bg-paper/70"
                        }`}
                      >
                        <span
                          className={`mt-[3px] grid size-4 shrink-0 place-items-center rounded-full text-[10px] ${
                            done ? "bg-ink text-white" : "ring-1 ring-line"
                          }`}
                        >
                          {done && (
                            <Check className="size-2.5" aria-hidden="true" />
                          )}
                        </span>
                        {p.title}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </nav>

        <div ref={mainRef} className="min-w-0 flex-1 overflow-y-auto">
          <article
            key={current.key}
            className="mx-auto max-w-3xl animate-[rise_240ms_ease-out] px-6 pb-16 pt-8"
          >
            <p className="text-[13px] text-muted">
              {current.lesson.title}, página {current.pageIndex + 1} de{" "}
              {current.lesson.pages.length}
            </p>
            <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.015em]">
              {page.title}
            </h1>
            <div className="mt-6 space-y-6">
              {page.blocks.map((b, i) => (
                <BlockView key={i} block={b} />
              ))}
            </div>

            <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-5">
              {prev ? (
                <button
                  type="button"
                  onClick={() => setIndex(index - 1)}
                  className="inline-flex max-w-[45%] items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] text-ink/80 ring-1 ring-line transition hover:bg-bench"
                >
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{titleOf(prev)}</span>
                </button>
              ) : (
                <span />
              )}
              {next ? (
                <button
                  type="button"
                  onClick={() => setIndex(index + 1)}
                  className="inline-flex max-w-[55%] items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13.5px] font-medium text-white transition hover:bg-ink/90"
                >
                  <span className="truncate">{titleOf(next)}</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </button>
              ) : finish ? (
                <button
                  type="button"
                  onClick={finish.onClick}
                  className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 py-2 text-[13.5px] font-medium text-white transition hover:bg-signal/90"
                >
                  {finish.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
            </div>
          </article>
        </div>
        {practice && (
          <PracticeDock practice={practice} lesson={current.lesson} />
        )}
      </div>
    </PracticeProvider>
  );
}

/** Progresso por lição (vale em qualquer lugar onde a lição aparece). */
export function lessonProgress(lessonId: string, pageCount: number): number {
  const seen = (prefs.get(`licao:${lessonId}`) ?? "")
    .split(",")
    .filter(Boolean);
  return Math.min(1, seen.length / pageCount);
}

function markLessonPage(lessonId: string, page: number): void {
  const seen = new Set(
    (prefs.get(`licao:${lessonId}`) ?? "").split(",").filter(Boolean),
  );
  seen.add(String(page));
  prefs.set(`licao:${lessonId}`, [...seen].join(","));
}
