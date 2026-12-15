import { prefs } from "./labels";

/** Progresso das missões do dia, guardado só neste navegador: um valor por passo. */
export type StepState = "flag" | "solucao";

export function stepState(missionId: string, stepId: string): StepState | null {
  const v = prefs.get(`missao:${missionId}:${stepId}`);
  return v === "flag" || v === "solucao" ? v : null;
}

export function markStep(missionId: string, stepId: string, withSolution: boolean): void {
  if (stepState(missionId, stepId)) return;
  prefs.set(`missao:${missionId}:${stepId}`, withSolution ? "solucao" : "flag");
}
