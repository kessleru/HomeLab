import type { Area, Level } from "@homelab/shared";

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
  /** Chaves guardadas (sem o prefixo `homelab:`). */
  keys(): string[] {
    try {
      return Object.keys(localStorage)
        .filter((k) => k.startsWith("homelab:"))
        .map((k) => k.slice("homelab:".length));
    } catch {
      return [];
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(`homelab:${key}`);
    } catch {
      /* sem armazenamento: nada a apagar */
    }
  },
};

/** Chaves do progresso das lições: páginas lidas por lição (`licao:`), onde a pessoa parou lendo uma lição
 * (`leitura:`) e as lições dentro de um caso (`caso:<id>:pagina` e `caso:<id>:vistas`). */
export function isLessonProgressKey(key: string): boolean {
  return key.startsWith("licao:") || key.startsWith("leitura:") || /^caso:.+:(pagina|vistas)$/.test(key);
}

/** Apaga só o progresso das lições; casos resolvidos, anotações e preferências ficam. */
export function resetLessonProgress(): number {
  const keys = prefs.keys().filter(isLessonProgressKey);
  for (const k of keys) prefs.remove(k);
  return keys.length;
}

export function hasLessonProgress(): boolean {
  return prefs.keys().some(isLessonProgressKey);
}

/** Junta as quebras de linha do YAML num parágrafo só; linha em branco continua separando parágrafos. */
export function prose(text: string): string {
  return text.trim().replace(/([^\n])\n(?!\n)/g, "$1 ");
}
