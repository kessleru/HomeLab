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

/** Uma linha do registro de subida do lab (o "terminal" que aparece enquanto as máquinas sobem). */
export interface LabLogLine {
  seq: number;
  kind: "cmd" | "out" | "info" | "ok" | "erro";
  text: string;
}

export interface LabLog {
  lines: LabLogLine[];
  /** Último seq conhecido: o cliente pede de novo a partir daqui. */
  last: number;
  /** Número da subida a que as linhas pertencem (cresce a cada lab novo). */
  run: number;
  /** A subida desse `run` já terminou (deu certo ou falhou). */
  done: boolean;
}
