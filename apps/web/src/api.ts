import type {
  CaseSummary,
  CheckResult,
  NodeInspect,
  HealthInfo,
  LabState,
  CheckItemResult,
  LessonSummary,
  PublicLesson,
  PublicCase,
  PublicMission,
  AnswerResult,
  SceneExample,
} from "@homelab/shared";

export type SceneExampleWithSource = SceneExample & { source: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Erro ${res.status}`);
  return body as T;
}

export const api = {
  health: () => request<HealthInfo>("/api/health"),
  cases: () => request<CaseSummary[]>("/api/cases"),
  case: (id: string) => request<PublicCase>(`/api/cases/${encodeURIComponent(id)}`),
  currentLab: () => request<LabState | undefined>("/api/labs/current"),
  startLab: (caseId: string) => request<LabState>("/api/labs", { method: "POST", body: JSON.stringify({ caseId }) }),
  stopLab: (labId: string) => request<void>(`/api/labs/${labId}`, { method: "DELETE" }),
  lessons: () => request<LessonSummary[]>("/api/lessons"),
  lesson: (id: string) => request<PublicLesson>(`/api/lessons/${encodeURIComponent(id)}`),
  sceneExamples: () => request<SceneExampleWithSource[]>("/api/scene-examples"),
  checkOne: (labId: string, checkId: string) =>
    request<CheckItemResult>(`/api/labs/${labId}/check/${encodeURIComponent(checkId)}`, { method: "POST" }),
  check: (labId: string) => request<CheckResult>(`/api/labs/${labId}/check`, { method: "POST" }),
  missionsToday: () => request<PublicMission[]>("/api/missions/today"),
  answer: (labId: string, step: string, text: string) =>
    request<AnswerResult>(`/api/labs/${labId}/answer`, { method: "POST", body: JSON.stringify({ step, text }) }),
};

export function terminalUrl(labId: string, nodeId: string): string {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${location.host}/api/labs/${labId}/nodes/${nodeId}/terminal`;
}

export function trafficUrl(labId: string): string {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${location.host}/api/labs/${labId}/traffic`;
}

export function inspectNode(labId: string, nodeId: string): Promise<NodeInspect> {
  return fetch(`/api/labs/${labId}/nodes/${nodeId}/inspect`).then(async (r) => {
    if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Não deu para ler a máquina.");
    return r.json() as Promise<NodeInspect>;
  });
}
