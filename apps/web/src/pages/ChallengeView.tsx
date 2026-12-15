import { useCallback, useEffect, useRef, useState } from "react";
import { CHALLENGE_CHECK, challengeLabId, type LabState, type PublicChallenge } from "@homelab/shared";
import { ArrowLeft, CircleCheck, Keyboard, LoaderCircle, Play } from "lucide-react";
import { api } from "../api";
import { XTerm } from "../components/XTerm";
import { ClayLoading } from "../components/ClayLoading";
import { LabBootLog } from "../components/LabBootLog";
import { Inline, Md } from "../lib/md";
import { useLabGone } from "../lib/useLabGone";
import { markSolved, solvedAt } from "../lib/challengeProgress";
import { Chips, Level } from "./Challenges";

type Editor = "nano" | "vi";

const COLA: Record<Editor, { title: string; note: string; keys: [string, string][] }> = {
  nano: {
    title: "Cola do nano",
    note: "O ^ da barra de baixo do nano é o Ctrl.",
    keys: [
      ["Setas", "andar pelo texto"],
      ["Ctrl+O", "gravar; o Enter confirma o nome"],
      ["Ctrl+X", "sair (pergunta se grava: Y ou N)"],
      ["Ctrl+K", "recortar a linha"],
      ["Ctrl+U", "colar a linha"],
      ["Ctrl+W", "procurar"],
      ["Alt+U", "desfazer"],
      ["Ctrl+⇧+V", "colar do navegador"],
    ],
  },
  vi: {
    title: "Cola do vi",
    note: "O vi abre no modo de comando: as teclas são ordens, não texto.",
    keys: [
      ["i", "começar a escrever onde está o cursor"],
      ["o", "abrir uma linha embaixo e escrever"],
      ["Esc", "parar de escrever"],
      ["G", "ir para a última linha"],
      ["dd", "apagar a linha"],
      [":wq", "gravar e sair (Esc antes)"],
      [":q!", "sair sem gravar"],
    ],
  },
};

type Status = "desligada" | "ligando" | "pronta" | "erro";

/** Um desafio: a missão à esquerda e a máquina de verdade à direita. */
export function ChallengeView({ challengeId }: { challengeId: string }) {
  const [c, setC] = useState<PublicChallenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("desligada");
  const [lab, setLab] = useState<LabState | undefined>();
  const [labError, setLabError] = useState<string | null>(null);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [cola, setCola] = useState<Editor | null>(null);
  const line = useRef("");

  useEffect(() => {
    api.challenges().then((list) => {
      const found = list.find((x) => x.id === challengeId);
      if (found) setC(found);
      else setError("Desafio não encontrado.");
    }, (e: Error) => setError(e.message));
    setSolved(!!solvedAt(challengeId));
    api.currentLab().then((cur) => {
      if (cur?.caseId === challengeLabId(challengeId) && cur.status === "pronto") {
        setLab(cur);
        setStatus("pronta");
      }
    }, () => undefined);
  }, [challengeId]);

  useLabGone(lab?.id, () => {
    setLab(undefined);
    setStatus("erro");
    setLabError("A máquina foi desligada porque outro lab subiu no lugar dela. Ligue de novo para continuar.");
  });

  const start = () => {
    setStatus("ligando");
    setLabError(null);
    setResult(null);
    api.startLab(challengeLabId(challengeId)).then(
      (l) => {
        setLab(l);
        setStatus("pronta");
      },
      (e: Error) => {
        setLabError(e.message);
        setStatus("erro");
      },
    );
  };

  const win = useCallback(() => {
    markSolved(challengeId, showSolution);
    setSolved(true);
  }, [challengeId, showSolution]);

  const submit = () => {
    if (!lab || !c) return;
    setChecking(true);
    setResult(null);
    const done = (ok: boolean, msg: string) => {
      setResult({ ok, msg });
      if (ok) win();
    };
    const p =
      c.goal.type === "estado"
        ? api.checkOne(lab.id, CHALLENGE_CHECK).then((r) => done(r.passed, r.passed ? "A máquina está do jeito certo." : (r.message ?? "Ainda não.")))
        : api.answer(lab.id, text).then((r) =>
            done(r.correct, r.correct ? (c.goal.type === "flag" ? "Flag certa." : "Resposta certa.") : c.goal.type === "flag" ? "Essa não é a flag desta máquina. Confira se copiou inteira, com flag{ e }." : "Resposta errada. Confira de novo na máquina."),
          );
    p.catch((e: Error) => setResult({ ok: false, msg: e.message })).finally(() => setChecking(false));
  };

  // A cola do editor aparece quando a pessoa abre o nano ou o vi, e some quando o prompt volta.
  const onInput = useCallback((data: string) => {
    for (const ch of data) {
      if (ch === "\r") {
        const cmd = line.current.trim();
        if (/^(sudo\s+)?nano(\s|$)/.test(cmd)) setCola("nano");
        else if (/^(sudo\s+)?(vi|vim)(\s|$)/.test(cmd)) setCola("vi");
        line.current = "";
      } else if (ch === "\x7f") line.current = line.current.slice(0, -1);
      else if (ch >= " ") line.current += ch;
    }
  }, []);
  const host = c?.host ?? "";
  const onOutput = useCallback(
    (data: string) => {
      // eslint-disable-next-line no-control-regex
      const clean = data.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "");
      if (host && new RegExp(`${host}:[^\\s]*[#$] $`).test(clean)) setCola((x) => (x ? null : x));
    },
    [host],
  );

  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!c) return <ClayLoading label="Abrindo o desafio…" className="py-24" />;

  const solutionVisible = solved || showSolution;

  return (
    <div className="grid h-full grid-cols-[400px_1fr]">
      <aside className="overflow-y-auto border-r border-line px-6 py-5">
        <a href="#/desafios" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Desafios
        </a>
        <h1 className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.01em]">{c.title}</h1>
        <div className="mt-2 flex items-center gap-3">
          <Chips items={c.commands} />
          <Level level={c.level} />
        </div>
        <div className="mt-4 rounded-xl bg-bench px-4 py-3 ring-1 ring-line">
          <Md text={c.story} className="text-[14px] leading-relaxed" />
        </div>

        <div className="mt-4 grid gap-1.5">
          {c.hints.map((h, i) =>
            i < hints ? (
              <div key={i} className="rounded-[10px] bg-[#f2f5ff] px-3 py-2.5 text-[13.5px] ring-1 ring-[#d6e0fd]">
                <b className="text-[13px]">Dica {i + 1}</b>
                <br />
                <Inline text={h} />
              </div>
            ) : i === hints ? (
              <button
                key={i}
                type="button"
                onClick={() => setHints(i + 1)}
                className="flex justify-between rounded-[10px] px-3 py-2.5 text-[13.5px] ring-1 ring-line transition hover:bg-bench"
              >
                <span>Dica {i + 1}</span>
                <span className="text-[12px] text-muted">mostrar</span>
              </button>
            ) : null,
          )}
          {!solutionVisible && (
            <button
              type="button"
              onClick={() => setShowSolution(true)}
              className="flex justify-between rounded-[10px] px-3 py-2.5 text-[13.5px] ring-1 ring-line transition hover:bg-bench"
            >
              <span>Ver a solução</span>
              <span className="text-[12px] text-muted">a flag não conta no placar</span>
            </button>
          )}
        </div>

        <div className="mt-5">
          {c.goal.type === "estado" ? (
            <button
              type="button"
              onClick={submit}
              disabled={status !== "pronta" || checking}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-signal px-5 text-[14px] font-semibold text-white transition hover:bg-signal/90 disabled:bg-line disabled:text-muted"
            >
              {checking && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              Conferir na máquina
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label htmlFor="resposta" className="text-[12.5px] text-muted">
                {c.goal.type === "flag" ? "Flag" : c.goal.label}
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="resposta"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={c.goal.type === "flag" ? "flag{...}" : ""}
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-[10px] px-3 py-2 font-mono text-[13px] ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-signal"
                />
                <button
                  type="submit"
                  disabled={status !== "pronta" || checking || !text.trim()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 text-[14px] font-semibold text-white transition hover:bg-signal/90 disabled:bg-line disabled:text-muted"
                >
                  {checking && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
                  Conferir
                </button>
              </div>
            </form>
          )}
          {status !== "pronta" && <p className="mt-2 text-[12.5px] text-muted">Ligue a máquina ao lado para conferir.</p>}
          {result && (
            <p className={`mt-3 flex gap-2 text-[14px] ${result.ok ? "text-ok" : "text-fail"}`} role="status">
              {result.ok && <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
              {result.msg}
            </p>
          )}
        </div>

        {solutionVisible && (
          <section className="mt-6 border-t border-line pt-5">
            <h2 className="text-[15px] font-semibold">Como resolver</h2>
            <ol className="mt-3 grid gap-3">
              {c.solution.map((s, i) => (
                <li key={i} className="text-[13.5px] leading-relaxed">
                  <code className="block whitespace-pre-wrap break-words rounded-lg bg-[#111318] px-3 py-2 font-mono text-[12.5px] text-[#E6E8EC]">{s.cmd}</code>
                  <span className="mt-1 block text-ink/80">
                    <Inline text={s.what} />
                  </span>
                </li>
              ))}
            </ol>
            {solved && <Md text={c.takeaway} className="mt-4 rounded-xl bg-ok/5 px-4 py-3 text-[14px] leading-relaxed ring-1 ring-ok/30" />}
          </section>
        )}
      </aside>

      <section className="flex min-h-0 flex-col bg-frame p-4">
        {status === "pronta" && lab ? (
          <div className="flex min-h-0 flex-1 gap-3">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[14px] bg-[#111318] p-2 shadow-terminal">
              <XTerm key={lab.id} labId={lab.id} nodeId={c.host} onInput={onInput} onOutput={onOutput} />
            </div>
            {c.editor || cola ? (
              <div className="flex w-[250px] shrink-0 flex-col gap-2">
                {cola ? (
                  <Cola editor={cola} onClose={() => setCola(null)} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setCola(c.editor ?? "nano")}
                    className="inline-flex items-center gap-2 self-start rounded-full bg-paper px-3 py-1.5 text-[13px] ring-1 ring-line hover:bg-bench"
                  >
                    <Keyboard className="size-4" aria-hidden="true" />
                    Cola do {c.editor ?? "nano"}
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : status === "ligando" ? (
          <div className="flex flex-1 flex-col justify-center gap-4">
            <ClayLoading label="Ligando a máquina…" hideLabel />
            <LabBootLog active />
          </div>
        ) : (
          <div className="grid flex-1 place-items-center text-center">
            <div>
              <button
                type="button"
                onClick={start}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-medium text-white transition hover:bg-ink/90"
              >
                <Play className="size-4" aria-hidden="true" />
                Ligar a máquina {c.host}
              </button>
              {labError && <p className="mx-auto mt-3 max-w-md text-[13px] text-fail">{labError}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Cola({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const c = COLA[editor];
  return (
    <div className="rounded-[14px] bg-paper p-3.5 ring-1 ring-line">
      <div className="flex items-start justify-between">
        <h3 className="text-[14px] font-semibold">{c.title}</h3>
        <button type="button" onClick={onClose} className="text-[12px] text-muted hover:text-ink">
          fechar
        </button>
      </div>
      <p className="mb-2 text-[12px] text-muted">{c.note}</p>
      {c.keys.map(([k, what]) => (
        <div key={k} className="grid grid-cols-[76px_1fr] items-center gap-2 border-t border-line py-1.5 text-[13px]">
          <kbd className="rounded-md bg-bench px-1.5 py-0.5 text-center font-mono text-[11.5px] font-semibold ring-1 ring-line">{k}</kbd>
          <span>{what}</span>
        </div>
      ))}
    </div>
  );
}
