import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicCase } from "@homelab/shared";
import type { FlowMark, PacketState } from "../components/Topology";
import { routeBetween } from "./topology";

export interface FlowLogEntry {
  id: string;
  text: string;
  tone: "neutro" | "parou" | "chegou";
}

const HOP_MS = 620;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Anima o caminho de um pedido pelos cabos do canvas.
 * "antes": o pedido anda até onde o problema o para. "depois": chega ao destino.
 */
export function useFlowPlayback(caseDef: PublicCase | null) {
  const [packet, setPacket] = useState<PacketState | null>(null);
  const [marks, setMarks] = useState<Record<string, FlowMark>>({});
  const [log, setLog] = useState<FlowLogEntry[]>([]);
  const [running, setRunning] = useState(false);
  const run = useRef(0);

  useEffect(() => () => void (run.current += 1), []);

  const nameOf = useCallback(
    (id: string) => {
      if (!caseDef) return id;
      if (id.startsWith("net:")) return caseDef.networks.find((n) => `net:${n.id}` === id)?.label ?? id;
      return caseDef.nodes.find((n) => n.id === id)?.label ?? id;
    },
    [caseDef],
  );

  const reset = useCallback(() => {
    run.current += 1;
    setPacket(null);
    setMarks({});
    setLog([]);
    setRunning(false);
  }, []);

  const playOnce = useCallback(
    async (kind: "antes" | "depois", reason: string | undefined, token: number) => {
      const flow = caseDef!.flow!;
      const isNetwork = caseDef!.networks.some((n) => n.id === flow.stopsAt);
      const stop = isNetwork ? `net:${flow.stopsAt}` : flow.stopsAt;
      let hops = routeBetween(caseDef!, flow.from, flow.to);
      if (kind === "antes") {
        const idx = hops.findIndex((h) => h.arrive === stop);
        hops = stop === flow.from ? [] : hops.slice(0, idx + 1);
      }
      const alive = () => run.current === token;
      const push = (e: Omit<FlowLogEntry, "id">) => setLog((l) => [...l, { ...e, id: `${token}-${l.length}` }]);

      setMarks({ [flow.from]: { state: "aqui" } });
      push({ text: `${kind === "antes" ? "Antes da correção" : "Depois da correção"}: ${nameOf(flow.from)} envia o pedido`, tone: "neutro" });
      for (const [i, hop] of hops.entries()) {
        if (!alive()) return;
        setPacket({ edgeId: hop.edgeId, reverse: hop.reverse, key: `${token}-${kind}-${i}`, color: "#3B6EF5", durationMs: HOP_MS });
        await sleep(HOP_MS);
        if (!alive()) return;
        setMarks({ [hop.arrive]: { state: "aqui" } });
        push({ text: `${hop.arrive.startsWith("net:") ? "Atravessa" : "Chega em"} ${nameOf(hop.arrive)}`, tone: "neutro" });
      }
      await sleep(250);
      if (!alive()) return;
      setPacket(null);
      if (kind === "antes") {
        const message = reason ?? "O pedido para aqui. Por quê? Investigue no terminal.";
        setMarks({ [stop]: { state: "parou", message: reason ? "O pedido parou aqui" : "Parou aqui. Por quê?" } });
        push({ text: message, tone: "parou" });
      } else {
        setMarks({ [flow.to]: { state: "chegou", message: "Chegou" } });
        push({ text: flow.success, tone: "chegou" });
      }
    },
    [caseDef, nameOf],
  );

  /**
   * Sem `reason` (antes de resolver): só mostra onde o pedido para.
   * Com `reason` (vem do servidor depois que tudo passa): mostra o porquê e o caminho consertado.
   */
  const play = useCallback(
    async (reason?: string) => {
      if (!caseDef?.flow) return;
      reset();
      const token = run.current;
      setRunning(true);
      const solved = reason !== undefined;
      await playOnce("antes", reason, token);
      if (solved && run.current === token) {
        await sleep(1400);
        if (run.current === token) {
          setLog((l) => [...l, { id: `${token}-sep`, text: "", tone: "neutro" }]);
          await playOnce("depois", reason, token);
        }
      }
      if (run.current === token) setRunning(false);
    },
    [caseDef, playOnce, reset],
  );

  return { packet, marks, log, running, play, reset };
}
