import { prefs } from "./labels";

/** Progresso dos desafios, guardado só neste navegador. */
export function solvedAt(id: string): string | null {
  return prefs.get(`desafio:${id}`);
}

export function markSolved(id: string, withSolution: boolean): void {
  if (solvedAt(id)) return;
  prefs.set(`desafio:${id}`, `${new Date().toISOString()}${withSolution ? " solucao" : ""}`);
}

/** Flags que valem: desafios resolvidos sem abrir a solução antes. */
export function flagCount(ids: string[]): number {
  return ids.filter((id) => {
    const v = solvedAt(id);
    return v !== null && !v.endsWith("solucao");
  }).length;
}
