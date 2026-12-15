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

/** Um pacote que uma máquina do lab recebeu, capturado com tcpdump dentro dela. */
export interface TrafficEvent {
  /** Hora da captura, em milissegundos. */
  t: number;
  /** Máquina que mandou (pelo endereço MAC). Vazio quando veio de fora do lab (o gateway do Docker). */
  from: string | null;
  /** Máquina que recebeu. */
  to: string;
  /** Rede por onde o pacote passou. */
  network: string;
  proto: "icmp" | "tcp" | "udp" | "dns" | "arp" | "outro";
  /** Resumo curto para mostrar no fio, como "ping" ou "TCP :80 SYN". */
  label: string;
  /** Linha completa em português para o registro. */
  text: string;
}

/** Mensagens do WebSocket de tráfego: um pacote, um aviso ou um resumo de pacotes descartados. */
export type TrafficMessage =
  | { type: "pacote"; event: TrafficEvent }
  | { type: "aviso"; text: string }
  | { type: "descartados"; count: number };

/** Estado real de uma máquina do lab, lido de dentro dela (o "Raio-X"). */
export interface NodeInspect {
  addresses: { iface: string; cidr: string }[];
  routes: string[];
  listening: { proto: string; address: string; port: string }[];
  /** Regras do iptables (formato `iptables -S`); null quando a máquina não tem iptables. */
  firewall: string[] | null;
  processes: { pid: string; user: string; command: string }[];
  disk: { mount: string; size: string; used: string; percent: string }[];
}

/** Resposta do servidor ao conferir uma flag ou uma resposta de desafio. */
export interface AnswerResult {
  correct: boolean;
}
