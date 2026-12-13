import type { Area, Kind, Level } from "@homelab/shared";

export const levelName: Record<Level, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export const areaName: Record<Area, string> = {
  linux: "Linux",
  redes: "Redes",
  web: "Web",
  nuvem: "Nuvem",
  deploy: "Deploy",
  arquitetura: "Arquitetura",
};

export const kindName: Record<Kind, string> = {
  consertar: "Consertar",
  construir: "Construir do zero",
};

/** Guarda preferências pequenas; o navegador pode recusar o armazenamento. */
export const prefs = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(`homelab:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(`homelab:${key}`, value);
    } catch {
      /* sem armazenamento: segue sem lembrar */
    }
  },
};

/** Junta as quebras de linha do YAML num parágrafo só; linha em branco continua separando parágrafos. */
export function prose(text: string): string {
  return text.trim().replace(/([^\n])\n(?!\n)/g, "$1 ");
}
