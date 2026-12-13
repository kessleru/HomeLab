/** Tipos trocados entre o servidor e a interface. */
import type { Debrief } from "./schema.js";

export type LabStatus = "subindo" | "pronto" | "erro" | "encerrado";

export interface LabNodeState {
  id: string;
  container: string;
  running: boolean;
}

export interface LabState {
  id: string;
  caseId: string;
  status: LabStatus;
  nodes: LabNodeState[];
  error?: string;
  startedAt: string;
}

export interface CheckItemResult {
  id: string;
  description: string;
  passed: boolean;
  /** Mensagem curta para quem está estudando (nunca o comando da verificação). */
  message?: string;
}

export interface CheckResult {
  passed: boolean;
  items: CheckItemResult[];
  checkedAt: string;
  /** Só vem quando tudo passou. */
  debrief?: Debrief;
}

export interface HealthInfo {
  ok: boolean;
  docker: boolean;
  /** Por que o Docker não respondeu: parado ou sem permissão para o seu usuário. */
  dockerProblem?: "parado" | "permissao";
  image: string;
  imageAvailable: boolean;
  message?: string;
}

/** Mensagens do terminal via WebSocket (cliente → servidor). */
export type TerminalClientMessage =
  | { type: "input"; data: string }
  | { type: "resize"; cols: number; rows: number };
