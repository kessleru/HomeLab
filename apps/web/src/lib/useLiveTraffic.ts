import type { PublicCase, TrafficEvent, TrafficMessage } from "@homelab/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { trafficUrl } from "../api";

/** Um pacote correndo num cabo. `delayMs` deixa o segundo trecho (rede → máquina) sair depois do primeiro. */
export interface LiveDot {
  key: string;
  reverse: boolean;
  color: string;
  delayMs: number;
  durationMs: number;
}

const HOP_MS = 420;
const MAX_PER_EDGE = 10;
const LOG_SIZE = 40;

/** Cor por protocolo. O azul fica para o ping, que é o que a pessoa mais dispara para testar. */
export const PROTO_COLOR: Record<TrafficEvent["proto"], string> = {
  icmp: "#3B6EF5",
  tcp: "#111318",
  udp: "#6B7280",
  dns: "#6B7280",
  arp: "#B6BCC7",
  outro: "#9AA3B2",
};

/**
 * Tráfego de verdade do lab: abre o WebSocket de captura e transforma cada pacote recebido por uma máquina
 * em dois trechos animados no desenho (máquina de origem → rede → máquina de destino).
 */
export function useLiveTraffic(caseDef: PublicCase | null, labId: string | null, enabled: boolean) {
  const [dots, setDots] = useState<Record<string, LiveDot[]>>({});
  const [log, setLog] = useState<TrafficEvent[]>([]);
  const [warning, setWarning] = useState<string | null>(null);
  const [dropped, setDropped] = useState(0);
  const pending = useRef<Array<{ edge: string; dot: LiveDot }>>([]);
  const pendingLog = useRef<TrafficEvent[]>([]);

  // Cabo de cada máquina em cada rede: o mesmo id que o desenho da topologia usa.
  const edgeOf = useMemo(() => {
    const m = new Map<string, string>();
    caseDef?.nodes.forEach((n) => n.interfaces.forEach((i, idx) => m.set(`${n.id}|${i.network}`, `${n.id}:eth${idx}`)));
    return m;
  }, [caseDef]);

  useEffect(() => {
    setDots({});
    setLog([]);
    setWarning(null);
    setDropped(0);
    if (!enabled || !labId) return;

    let seq = 0;
    const ws = new WebSocket(trafficUrl(labId));
    ws.onmessage = (msg) => {
      const m = JSON.parse(String(msg.data)) as TrafficMessage;
      if (m.type === "aviso") setWarning(m.text);
      else if (m.type === "descartados") setDropped((d) => d + m.count);
      else {
        const e = m.event;
        const color = PROTO_COLOR[e.proto];
        const out = e.from ? edgeOf.get(`${e.from}|${e.network}`) : undefined;
        const inn = edgeOf.get(`${e.to}|${e.network}`);
        const key = `${++seq}`;
        if (out) pending.current.push({ edge: out, dot: { key: `${key}a`, reverse: false, color, delayMs: 0, durationMs: HOP_MS } });
        if (inn) {
          pending.current.push({
            edge: inn,
            dot: { key: `${key}b`, reverse: true, color, delayMs: out ? HOP_MS : 0, durationMs: HOP_MS },
          });
        }
        pendingLog.current.push(e);
      }
    };
    ws.onerror = () => setWarning("A conexão com a captura caiu. Desligue e ligue o tráfego ao vivo de novo.");

    // Junta os pacotes e atualiza a tela 10 vezes por segundo, em vez de uma vez por pacote.
    const flush = setInterval(() => {
      const batch = pending.current.splice(0);
      const logs = pendingLog.current.splice(0);
      if (logs.length) setLog((l) => [...logs.reverse(), ...l].slice(0, LOG_SIZE));
      if (!batch.length) return;
      setDots((prev) => {
        const next = { ...prev };
        for (const { edge, dot } of batch) next[edge] = [...(next[edge] ?? []), dot].slice(-MAX_PER_EDGE);
        return next;
      });
      const keys = new Set(batch.map((b) => b.dot.key));
      setTimeout(() => {
        setDots((prev) => {
          const next: Record<string, LiveDot[]> = {};
          for (const [edge, list] of Object.entries(prev)) {
            const kept = list.filter((d) => !keys.has(d.key));
            if (kept.length) next[edge] = kept;
          }
          return next;
        });
      }, HOP_MS * 2 + 200);
    }, 100);

    return () => {
      clearInterval(flush);
      ws.close();
      pending.current = [];
      pendingLog.current = [];
    };
  }, [enabled, labId, edgeOf]);

  return { dots, log, warning, dropped };
}
