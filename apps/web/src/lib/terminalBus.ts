import { useSyncExternalStore } from "react";

/**
 * Liga as partes da tela aos terminais abertos: quem quer mandar texto (a caixa de ferramentas, por exemplo)
 * não precisa saber onde o terminal está. O texto vai para o último terminal em que a pessoa clicou.
 */
const open = new Set<string>();
const handlers = new Map<string, (text: string) => void>();
const listeners = new Set<() => void>();
let lastFocused: string | null = null;
let version = 0;

function changed() {
  version++;
  for (const l of listeners) l();
}

export function registerTerminal(nodeId: string, onPaste: (text: string) => void): () => void {
  open.add(nodeId);
  handlers.set(nodeId, onPaste);
  if (!lastFocused) lastFocused = nodeId;
  changed();
  return () => {
    open.delete(nodeId);
    handlers.delete(nodeId);
    if (lastFocused === nodeId) lastFocused = open.values().next().value ?? null;
    changed();
  };
}

export function markFocused(nodeId: string): void {
  if (lastFocused === nodeId) return;
  lastFocused = nodeId;
  changed();
}

/** Escreve o texto no terminal em foco, sem apertar Enter. Devolve a máquina que recebeu, ou null. */
export function pasteToTerminal(text: string): string | null {
  const target = lastFocused && handlers.has(lastFocused) ? lastFocused : null;
  if (target) handlers.get(target)!(text);
  return target;
}

/** Máquina do terminal que vai receber o próximo texto (ou null quando não há terminal aberto). */
export function usePasteTarget(): string | null {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
  );
  return lastFocused && handlers.has(lastFocused) ? lastFocused : null;
}
