import { useCallback, useEffect, useMemo, useState } from "react";
import type { CheckResult, Debrief, LabState, PublicCase, PublicLesson } from "@homelab/shared";
import { LessonPlayer } from "../lesson/LessonPlayer";
import { LabBootLog } from "../components/LabBootLog";
import { ClayLoading } from "../components/ClayLoading";
import {
  Activity,
  BookOpen,
  ArrowLeft,
  CircleCheck,
  CircleX,
  LayoutGrid,
  LoaderCircle,
  PanelsTopLeft,
  Play,
  RotateCcw,
  Route,
  Square,
  SquareTerminal,
  X,
} from "lucide-react";
import { ReactFlowProvider } from "@xyflow/react";
import { api } from "../api";
import { prefs } from "../lib/labels";
import { useFlowPlayback, type FlowLogEntry } from "../lib/useFlowPlayback";
import { useLiveTraffic } from "../lib/useLiveTraffic";
import { TrafficPanel } from "../components/TrafficPanel";
import { MachineInspector } from "../components/MachineInspector";
import { useLabGone } from "../lib/useLabGone";
import { CaseOverview } from "./CaseOverview";
import { Topology } from "../components/Topology";
import { XTerm } from "../components/XTerm";
import { CasePanel, type Mode } from "../components/CasePanel";
import { Segmented } from "../components/ui";

type Busy = "subindo" | "encerrando" | null;
type View = "canvas" | "mosaico";

export function CaseView({ caseId }: { caseId: string }) {
  const [caseDef, setCaseDef] = useState<PublicCase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lab, setLab] = useState<LabState | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [labError, setLabError] = useState<string | null>(null);
  const [lessons, setLessons] = useState<PublicLesson[]>([]);
  /** Etapa da página. Todo caso abre na visão geral, e de lá a pessoa escolhe entre as lições e o lab. */
  const [stage, setStage] = useState<"visao" | "aprender" | "lab">("visao");
  const goToStage = (s: "visao" | "aprender" | "lab") => {
    setStage(s);
    window.scrollTo({ top: 0 });
  };
  const [mode, setMode] = useState<Mode>(() => (prefs.get("modo") === "desafio" ? "desafio" : "guiado"));
  const [view, setView] = useState<View>(() => (prefs.get("terminais") === "mosaico" ? "mosaico" : "canvas"));
  const [terminals, setTerminals] = useState<string[]>([]);
  const [focusTerminal, setFocusTerminal] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const solved = debrief !== null;
  const flowReason = debrief?.flowReason;
  const flow = useFlowPlayback(caseDef);
  /** Título do caso de outro lab que ainda está rodando (só um lab por vez). */
  const [otherLab, setOtherLab] = useState<string | null>(null);

  useEffect(() => {
    api
      .case(caseId)
      .then((c) => {
        setCaseDef(c);
        return Promise.all(c.learn.map((id) => api.lesson(id)));
      })
      .then(setLessons)
      .catch((e: Error) => setLoadError(e.message));
    // Se este caso já estava rodando (ex.: recarregou a página), continua de onde parou.
    api
      .currentLab()
      .then((current) => {
        if (current?.caseId === caseId && current.status === "pronto") setLab(current);
        else if (current && current.status === "pronto") {
          api
            .case(current.caseId)
            .then((c) => setOtherLab(c.title))
            .catch(() => setOtherLab(current.caseId));
        }
      })
      .catch(() => undefined);
  }, [caseId]);

  const clearSession = useCallback(() => {
    setTerminals([]);
    setFocusTerminal(null);
    setResult(null);
    setDebrief(null);
    flow.reset();
  }, [flow]);

  const startLab = useCallback(async () => {
    setBusy("subindo");
    setLabError(null);
    clearSession();
    try {
      setLab(await api.startLab(caseId));
      setOtherLab(null);
    } catch (e) {
      setLab(null);
      setLabError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }, [caseId, clearSession]);

  const stopLab = useCallback(async () => {
    if (!lab) return;
    setBusy("encerrando");
    await api.stopLab(lab.id).catch(() => undefined);
    setLab(null);
    clearSession();
    setBusy(null);
  }, [lab, clearSession]);

  const check = useCallback(async () => {
    if (!lab) return;
    setChecking(true);
    setLabError(null);
    try {
      const r = await api.check(lab.id);
      setResult(r);
      if (r.debrief) {
        setDebrief(r.debrief);
        prefs.set(`resolvido:${caseId}`, new Date().toISOString());
      }
    } catch (e) {
      setLabError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }, [lab, caseId]);

  const openTerminal = useCallback((id: string) => {
    setTerminals((list) => (list.includes(id) ? list : [...list, id]));
    setFocusTerminal(id);
  }, []);
  const closeTerminal = useCallback((id: string) => {
    setTerminals((list) => list.filter((n) => n !== id));
    setFocusTerminal((cur) => (cur === id ? null : cur));
  }, []);
  const openAll = () => {
    if (!caseDef) return;
    setTerminals(caseDef.nodes.map((n) => n.id));
  };
  const changeMode = (m: Mode) => {
    setMode(m);
    prefs.set("modo", m);
  };
  const changeView = (v: View) => {
    setView(v);
    prefs.set("terminais", v);
  };

  const ready = lab?.status === "pronto";
  const [trafficOn, setTrafficOn] = useState(false);
  const [inspecting, setInspecting] = useState<string | null>(null);

  useLabGone(lab?.id, () => {
    setLab(null);
    clearSession();
    setInspecting(null);
    setTrafficOn(false);
    setLabError('Este lab foi desligado porque outro caso ou lição subiu no lugar dele (só um roda por vez). Clique em "Subir lab" para continuar.');
  });
  const toggleInspect = useCallback((nodeId: string) => setInspecting((cur) => (cur === nodeId ? null : nodeId)), []);
  const traffic = useLiveTraffic(caseDef, ready ? lab!.id : null, trafficOn && ready);
  const flowAvailable = Boolean(caseDef?.flow) && (solved || mode === "guiado");

  const toolbar = useMemo(
    () =>
      caseDef && (
        <div className="flex items-center gap-2">
          {caseDef.flow && (
            <ToolButton
              icon={Route}
              onClick={() => void flow.play(solved ? (flowReason ?? "") : undefined)}
              disabled={!flowAvailable || flow.running}
              title={
                flowAvailable
                  ? solved
                    ? "Ver por que o pedido parava e o caminho consertado"
                    : "Ver até onde o pedido chega"
                  : "No modo Desafio, o fluxo aparece depois de resolver"
              }
            >
              {flow.running ? "Animando…" : "Ver o fluxo"}
            </ToolButton>
          )}
          {ready && (
            <>
              <ToolButton
                icon={Activity}
                onClick={() => setTrafficOn((on) => !on)}
                title={trafficOn ? "Parar de mostrar os pacotes" : "Mostrar nos fios os pacotes que as máquinas trocam de verdade"}
              >
                {trafficOn ? "Parar o tráfego" : "Tráfego ao vivo"}
              </ToolButton>
              <ToolButton icon={SquareTerminal} onClick={openAll} title="Abrir o terminal de todas as máquinas">
                Abrir todos
              </ToolButton>
              <div className="rounded-full bg-paper/90 shadow-card backdrop-blur">
                <Segmented
                  label="Onde ficam os terminais"
                  value={view}
                  onChange={(v) => changeView(v as View)}
                  options={[
                    ["canvas", "No canvas", PanelsTopLeft],
                    ["mosaico", "Mosaico", LayoutGrid],
                  ]}
                />
              </div>
            </>
          )}
        </div>
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [caseDef, flowAvailable, flow.running, flow.play, solved, flowReason, ready, view, trafficOn],
  );

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <p className="text-fail">Não consegui abrir este caso: {loadError}</p>
        <a href="#/casos" className="mt-4 inline-block text-signal hover:underline">
          Voltar para os casos
        </a>
      </div>
    );
  }
  if (!caseDef) return <ClayLoading label="Abrindo o caso…" className="py-24" />;

  if (stage === "visao") {
    if (lessons.length < caseDef.learn.length) return <ClayLoading label="Abrindo o caso…" className="py-24" />;
    return <CaseOverview caseDef={caseDef} lessons={lessons} onLessons={() => goToStage("aprender")} onLab={() => goToStage("lab")} />;
  }

  if (stage === "aprender" && caseDef.learn.length > 0) {
    if (lessons.length < caseDef.learn.length) return <ClayLoading label="Carregando as lições…" className="py-24" />;
    return (
      <LessonPlayer
        lessons={lessons}
        progressKey={`caso:${caseDef.id}`}
        header={
          <div className="mb-5 px-2">
            <button type="button" onClick={() => goToStage("visao")} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Visão geral do caso
            </button>
            <p className="mt-3 text-[12.5px] text-muted">Antes do lab</p>
            <p className="text-[15px] font-semibold leading-snug">{caseDef.title}</p>
            <button
              type="button"
              onClick={() => goToStage("lab")}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-ink/80 ring-1 ring-line transition hover:bg-paper"
            >
              Já sei isso, ir para o lab
            </button>
          </div>
        }
        finish={{ label: "Ir para o lab", onClick: () => goToStage("lab") }}
      />
    );
  }

  const labelOf = (id: string) => caseDef.nodes.find((n) => n.id === id)?.label ?? id;
  const ipOf = (id: string) => caseDef.nodes.find((n) => n.id === id)?.interfaces[0]?.ip ?? "";
  const mosaic = view === "mosaico" && ready && terminals.length > 0;

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_440px]">
      <div className="flex min-h-0 flex-col gap-3 p-3 pr-0">
        <header className="flex items-center gap-3 px-1">
          <button
            type="button"
            onClick={() => goToStage("visao")}
            className="rounded-full p-1.5 text-muted hover:bg-bench hover:text-ink"
            aria-label="Voltar para a visão geral do caso"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-semibold tracking-[-0.01em]">{caseDef.title}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {caseDef.learn.length > 0 && (
              <ToolButton icon={BookOpen} onClick={() => goToStage("aprender")} title="Voltar para as lições deste caso">
                Lições
              </ToolButton>
            )}
            <Segmented
              label="Modo"
              value={mode}
              onChange={(v) => changeMode(v as Mode)}
              options={[
                ["guiado", "Guiado"],
                ["desafio", "Desafio"],
              ]}
            />
            {ready ? (
              <>
                <ToolButton icon={RotateCcw} onClick={startLab} disabled={busy !== null} title="Derruba e sobe o lab do zero">
                  Recomeçar
                </ToolButton>
                <ToolButton icon={Square} onClick={stopLab} disabled={busy !== null} title="Remove as máquinas e redes deste lab">
                  {busy === "encerrando" ? "Encerrando…" : "Encerrar lab"}
                </ToolButton>
              </>
            ) : (
              <button
                type="button"
                onClick={startLab}
                disabled={busy !== null}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-signal px-4 text-[14px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(59,110,245,0.7)] transition hover:brightness-110 disabled:opacity-60"
              >
                {busy === "subindo" ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                {busy === "subindo" ? "Subindo o lab…" : "Subir lab"}
              </button>
            )}
          </div>
        </header>

        {otherLab && !ready && !labError && (
          <p className="mx-1 rounded-xl bg-bench px-4 py-2.5 text-[13.5px] text-ink/80 ring-1 ring-line">
            O lab de "{otherLab}" ainda está rodando. Só um lab sobe por vez, então subir este encerra aquele.
          </p>
        )}

        {labError && (
          <p role="alert" className="mx-1 animate-[rise_200ms_ease-out] rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] text-red-900 ring-1 ring-red-200">
            {labError}
          </p>
        )}

        <div className={`relative min-h-0 overflow-hidden rounded-panel ring-1 ring-line ${mosaic ? "basis-[42%]" : "flex-1"}`}>
          <ReactFlowProvider>
            <Topology
              caseDef={caseDef}
              live={ready}
              labId={ready ? lab!.id : null}
              canvasTerminals={view === "canvas" ? terminals : []}
              openTerminals={terminals}
              focusTerminal={focusTerminal}
              marks={flow.marks}
              packet={flow.packet}
              liveDots={traffic.dots}
              inspecting={ready ? inspecting : null}
              onInspectNode={toggleInspect}
              onOpenNode={openTerminal}
              onCloseTerminal={closeTerminal}
              onFocusTerminal={setFocusTerminal}
              toolbar={toolbar}
              overlay={
                flow.log.length > 0 ? (
                  <FlowLog entries={flow.log} title={caseDef.flow!.label} onClose={flow.reset} />
                ) : null
              }
            />
          </ReactFlowProvider>
          {ready && inspecting && (
            <div className="pointer-events-none absolute bottom-4 right-4 top-16 flex items-end">
              <div className="pointer-events-auto max-h-full">
                <MachineInspector
                  labId={lab!.id}
                  nodeId={inspecting}
                  name={caseDef.nodes.find((n) => n.id === inspecting)?.label ?? inspecting}
                  onClose={() => setInspecting(null)}
                />
              </div>
            </div>
          )}
          {!ready && busy !== "subindo" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
              <p className="rounded-full bg-paper/95 px-4 py-2 text-[13px] text-muted shadow-card ring-1 ring-line">
                Suba o lab e clique numa máquina para abrir o terminal dela.
              </p>
            </div>
          )}
          {busy === "subindo" && (
            <div className="absolute inset-0 grid place-items-center bg-bench/70 p-6 backdrop-blur-[2px]">
              <div className="flex w-full max-w-2xl flex-col items-center gap-5">
                <ClayLoading label="Subindo as máquinas…" hideLabel />
                <LabBootLog active className="w-full" />
              </div>
            </div>
          )}
        </div>

        {trafficOn && ready && (
          <TrafficPanel
            log={traffic.log}
            warning={traffic.warning}
            dropped={traffic.dropped}
            nameOf={(id) => caseDef.nodes.find((n) => n.id === id)?.label ?? id}
            onClose={() => setTrafficOn(false)}
          />
        )}

        {mosaic && (
          <div
            className={`grid min-h-0 flex-1 gap-3 ${terminals.length === 1 ? "grid-cols-1" : terminals.length <= 4 ? "grid-cols-2" : "grid-cols-3"}`}
          >
            {terminals.map((id) => (
              <section
                key={id}
                onMouseDownCapture={() => setFocusTerminal(id)}
                className={`flex min-h-0 animate-[rise_200ms_ease-out] flex-col overflow-hidden rounded-panel bg-ink ring-1 ${
                  focusTerminal === id ? "ring-signal" : "ring-black/40"
                }`}
                aria-label={`Terminal de ${labelOf(id)}`}
              >
                <div className="flex h-9 shrink-0 items-center gap-2 border-b border-white/10 px-3">
                  <span className="size-2 rounded-full bg-ok" />
                  <span className="text-[12.5px] font-medium text-white">{labelOf(id)}</span>
                  <span className="font-mono text-[11px] text-white/45">{ipOf(id)}</span>
                  <button
                    type="button"
                    onClick={() => closeTerminal(id)}
                    className="ml-auto rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white"
                    aria-label={`Fechar terminal de ${labelOf(id)}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="min-h-0 flex-1">
                  <XTerm labId={lab!.id} nodeId={id} autoFocus={focusTerminal === id} />
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <aside className="min-h-0 overflow-y-auto border-l border-line" aria-label="Caso">
        <CasePanel
          key={`${mode}-${lab?.id ?? "sem-lab"}`}
          caseDef={caseDef}
          mode={mode}
          labReady={ready}
          checking={checking}
          result={result}
          debrief={debrief}
          onCheck={check}
          onPlayFlow={caseDef.flow && solved ? () => void flow.play(flowReason ?? "") : undefined}
        />
      </aside>
    </div>
  );
}

function FlowLog({ entries, title, onClose }: { entries: FlowLogEntry[]; title: string; onClose: () => void }) {
  return (
    <div className="w-[320px] animate-[rise_200ms_ease-out] rounded-2xl bg-paper/95 p-3.5 shadow-card ring-1 ring-line backdrop-blur">
      <div className="flex items-start gap-2">
        <Route className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden="true" />
        <p className="text-[13px] font-medium leading-snug">{title}</p>
        <button type="button" onClick={onClose} className="-m-1 ml-auto rounded-md p-1 text-muted hover:bg-bench hover:text-ink" aria-label="Fechar o fluxo">
          <X className="size-3.5" />
        </button>
      </div>
      <ol className="mt-2.5 space-y-1.5" aria-live="polite">
        {entries.map((e) =>
          e.text === "" ? (
            <li key={e.id} className="my-2 border-t border-line" aria-hidden="true" />
          ) : (
            <li key={e.id} className="flex animate-[rise_160ms_ease-out] gap-2 text-[12.5px] leading-snug">
              {e.tone === "parou" ? (
                <CircleX className="mt-px size-3.5 shrink-0 text-fail" aria-hidden="true" />
              ) : e.tone === "chegou" ? (
                <CircleCheck className="mt-px size-3.5 shrink-0 text-ok" aria-hidden="true" />
              ) : (
                <span className="mt-[5px] size-1.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />
              )}
              <span className={e.tone === "neutro" ? "text-ink/80" : "font-medium"}>{e.text}</span>
            </li>
          ),
        )}
      </ol>
    </div>
  );
}

function ToolButton({
  icon: Icon,
  children,
  onClick,
  disabled,
  title,
}: {
  icon: typeof Play;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-3.5 text-[13px] font-medium shadow-card ring-1 ring-line transition hover:bg-bench disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </button>
  );
}
