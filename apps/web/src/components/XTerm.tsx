import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import type { TerminalClientMessage } from "@homelab/shared";
import { terminalUrl } from "../api";
import { markFocused, registerTerminal } from "../lib/terminalBus";

/** Um terminal de verdade dentro do container, via WebSocket. Ajusta o tamanho sozinho. */
export function XTerm({
  labId,
  nodeId,
  autoFocus = true,
  onInput,
  onOutput,
}: {
  labId: string;
  nodeId: string;
  autoFocus?: boolean;
  /** O que a pessoa digitou (os desafios usam para saber quando um editor abriu). */
  onInput?: (data: string) => void;
  /** O que o terminal recebeu da máquina. */
  onOutput?: (data: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  // Guardados em ref para o terminal não ser recriado quando a página troca as funções.
  const inputRef = useRef(onInput);
  const outputRef = useRef(onOutput);
  inputRef.current = onInput;
  outputRef.current = onOutput;

  useEffect(() => {
    const el = host.current!;
    const term = new Terminal({
      fontFamily: '"JetBrains Mono Variable", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 1.25,
      cursorBlink: true,
      scrollback: 5000,
      theme: {
        background: "#111318",
        foreground: "#E6E8EC",
        cursor: "#3B6EF5",
        selectionBackground: "#3B6EF555",
        black: "#111318",
        blue: "#6E95FF",
        brightBlue: "#8FADFF",
        green: "#4ADE80",
        red: "#F87171",
        yellow: "#FACC15",
      },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(el);

    const ws = new WebSocket(terminalUrl(labId, nodeId));
    const send = (msg: TerminalClientMessage) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    };
    let lastSize = "";
    const sendSize = () => {
      try {
        fit.fit();
      } catch {
        return;
      }
      const size = `${term.cols}x${term.rows}`;
      if (size === lastSize) return;
      lastSize = size;
      send({ type: "resize", cols: term.cols, rows: term.rows });
    };

    term.writeln(`\x1b[90mConectando em ${nodeId}…\x1b[0m`);
    ws.onopen = () => {
      lastSize = "";
      sendSize();
      if (autoFocus) term.focus();
    };
    ws.onmessage = (ev) => {
      const data = typeof ev.data === "string" ? ev.data : "";
      term.write(data);
      outputRef.current?.(data);
    };
    ws.onclose = (ev) => {
      if (ev.code !== 1000) term.writeln(`\r\n\x1b[90m[conexão encerrada]\x1b[0m`);
    };
    const input = term.onData((data) => {
      send({ type: "input", data });
      inputRef.current?.(data);
    });
    // Texto vindo de fora (botão "Colar" da caixa de ferramentas): entra como se a pessoa tivesse digitado.
    const unregister = registerTerminal(nodeId, (text) => {
      // Enter de terminal é \r, como o xterm faz ao colar: assim cada linha de um bloco roda como se fosse digitada.
      send({ type: "input", data: text.replace(/\r?\n/g, "\r") });
      term.focus();
    });
    const onFocusIn = () => markFocused(nodeId);
    el.addEventListener("focusin", onFocusIn);

    const ro = new ResizeObserver(() => sendSize());
    ro.observe(el);
    const focus = () => term.focus();
    el.addEventListener("mousedown", focus);

    return () => {
      el.removeEventListener("mousedown", focus);
      el.removeEventListener("focusin", onFocusIn);
      unregister();
      ro.disconnect();
      input.dispose();
      ws.close(1000);
      term.dispose();
    };
  }, [labId, nodeId, autoFocus]);

  return <div ref={host} className="h-full w-full" />;
}
