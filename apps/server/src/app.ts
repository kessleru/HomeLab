import Fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import fastifyStatic from "@fastify/static";
import { existsSync } from "node:fs";
import {
  toLessonSummary,
  dayKey,
  missionToLabSpec,
  missionsFor,
  toPublicMission,
  toPublicLesson,
  toPublic,
  toSummary,
  type Case,
  type Challenge,
  type HealthInfo,
  type Lesson,
} from "@homelab/shared";
import type { LoadedSceneExample } from "@homelab/shared/loader";
import type { Runtime } from "./docker/runtime.js";
import { LabError, LabManager } from "./labs.js";
import { attachTerminal } from "./terminal.js";
import { TrafficHub } from "./traffic.js";
import { INSPECT_SCRIPT, parseInspect } from "./inspect.js";

export interface AppDeps {
  cases: Case[];
  lessons?: Lesson[];
  challenges?: Challenge[];
  sceneExamples?: LoadedSceneExample[];
  runtime: Runtime;
  labs: LabManager;
  image: string;
  webDist?: string;
  logger?: boolean;
  traffic?: TrafficHub;
}

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({ logger: deps.logger ?? false });
  const byId = new Map(deps.cases.map((c) => [c.id, c]));

  await app.register(websocket);

  app.setErrorHandler((err: unknown, _req, reply) => {
    if (err instanceof LabError) {
      return reply.status(err.status).send({ error: err.message });
    }
    const e = err as { statusCode?: number; message?: string };
    const status = e.statusCode ?? 500;
    if (status >= 500) app.log.error(err);
    return reply.status(status).send({ error: status >= 500 ? "Erro inesperado no servidor." : e.message });
  });

  app.get("/api/health", async (): Promise<HealthInfo> => {
    const status = await deps.runtime.status();
    const docker = status === "ok";
    const imageAvailable = docker ? await deps.runtime.imageExists(deps.image) : false;
    let message: string | undefined;
    if (status === "permissao") message = "Seu usuário não tem permissão para usar o Docker: sudo usermod -aG docker $USER";
    else if (status === "parado") message = "O Docker não está rodando. Inicie com: sudo systemctl start docker";
    else if (!imageAvailable) message = "Falta a imagem dos nós. Rode na pasta do projeto: npm run image";
    return {
      ok: docker && imageAvailable,
      docker,
      ...(status === "ok" ? {} : { dockerProblem: status }),
      image: deps.image,
      imageAvailable,
      ...(message ? { message } : {}),
    };
  });

  app.get("/api/cases", async () => deps.cases.map(toSummary));

  app.get<{ Params: { id: string } }>("/api/cases/:id", async (req, reply) => {
    const c = byId.get(req.params.id);
    if (!c) return reply.status(404).send({ error: "Caso não encontrado." });
    return toPublic(c);
  });

  const lessons = deps.lessons ?? [];
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  app.get("/api/lessons", async () => lessons.map(toLessonSummary));
  app.get<{ Params: { id: string } }>("/api/lessons/:id", async (req, reply) => {
    const l = lessonById.get(req.params.id);
    if (!l) return reply.status(404).send({ error: "Lição não encontrada." });
    return toPublicLesson(l);
  });
  // As missões do dia saem da data do computador: virou meia-noite, vêm as novas.
  const missionsToday = () => missionsFor(deps.challenges ?? [], dayKey());
  app.get("/api/missions/today", async () => missionsToday().map(toPublicMission));

  app.post<{ Params: { labId: string }; Body: { step?: unknown; text?: unknown } }>("/api/labs/:labId/answer", async (req, reply) => {
    const { step, text } = req.body ?? {};
    if (typeof step !== "string") return reply.status(400).send({ error: "Informe o passo." });
    if (typeof text !== "string" || !text.trim()) return reply.status(400).send({ error: "Escreva a flag ou a resposta." });
    return deps.labs.answer(req.params.labId, step, text.slice(0, 200));
  });

  app.get("/api/scene-examples", async () => deps.sceneExamples ?? []);

  app.get<{ Querystring: { after?: string } }>("/api/labs/log", async (req) => deps.labs.logSince(Number(req.query.after) || 0));

  app.get("/api/labs/current", async (_req, reply) => {
    const lab = deps.labs.current();
    if (!lab) return reply.status(204).send();
    return lab;
  });

  app.post<{ Body: { caseId?: unknown } }>("/api/labs", async (req, reply) => {
    const caseId = req.body?.caseId;
    if (typeof caseId !== "string") return reply.status(400).send({ error: "Informe caseId." });
    if (caseId.startsWith("missao-")) {
      const mission = missionsToday().find((m) => m.id === caseId);
      if (!mission) return reply.status(404).send({ error: "Essa missão não é de hoje. Volte ao início para ver as de hoje." });
      deps.labs.register(missionToLabSpec(mission));
    }
    return deps.labs.start(caseId);
  });

  app.delete<{ Params: { labId: string } }>("/api/labs/:labId", async (req, reply) => {
    await deps.labs.destroy(req.params.labId);
    return reply.status(204).send();
  });

  app.post<{ Params: { labId: string } }>("/api/labs/:labId/check", async (req) => {
    return deps.labs.check(req.params.labId);
  });

  app.post<{ Params: { labId: string; checkId: string } }>("/api/labs/:labId/check/:checkId", async (req) => {
    return deps.labs.checkOne(req.params.labId, req.params.checkId);
  });

  app.get<{ Params: { labId: string; nodeId: string } }>("/api/labs/:labId/nodes/:nodeId/inspect", async (req) => {
    const container = deps.labs.containerFor(req.params.labId, req.params.nodeId);
    const r = await deps.runtime.exec(container, INSPECT_SCRIPT, { timeoutMs: 5000 }).catch(() => {
      throw new LabError("A máquina não respondeu. Se o lab foi desligado, suba de novo.", 404);
    });
    return parseInspect(r.stdout);
  });

  const traffic = deps.traffic ?? new TrafficHub(deps.runtime, deps.labs);
  app.get<{ Params: { labId: string } }>("/api/labs/:labId/traffic", { websocket: true }, (socket, req) => {
    let off: (() => void) | undefined;
    try {
      off = traffic.subscribe(req.params.labId, (m) => {
        if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(m));
      });
    } catch (err) {
      socket.send(JSON.stringify({ type: "aviso", text: (err as Error).message }));
      socket.close(4404, "não encontrado");
      return;
    }
    socket.on("close", () => off?.());
  });

  app.get<{ Params: { labId: string; nodeId: string } }>(
    "/api/labs/:labId/nodes/:nodeId/terminal",
    { websocket: true },
    (socket, req) => {
      let container: string;
      try {
        container = deps.labs.containerFor(req.params.labId, req.params.nodeId);
      } catch (err) {
        socket.send(`\r\n\x1b[31m${(err as Error).message}\x1b[0m\r\n`);
        socket.close(4404, "não encontrado");
        return;
      }
      void attachTerminal(socket, deps.runtime, container);
    },
  );

  if (deps.webDist && existsSync(deps.webDist)) {
    await app.register(fastifyStatic, { root: deps.webDist });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith("/api/")) return reply.status(404).send({ error: "Rota não encontrada." });
      return reply.sendFile("index.html");
    });
  }

  return app;
}
