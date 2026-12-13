import Fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import fastifyStatic from "@fastify/static";
import { existsSync } from "node:fs";
import { toPublic, toSummary, type Case, type HealthInfo } from "@homelab/shared";
import type { Runtime } from "./docker/runtime.js";
import { LabError, LabManager } from "./labs.js";
import { attachTerminal } from "./terminal.js";

export interface AppDeps {
  cases: Case[];
  runtime: Runtime;
  labs: LabManager;
  image: string;
  webDist?: string;
  logger?: boolean;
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

  app.get("/api/labs/current", async (_req, reply) => {
    const lab = deps.labs.current();
    if (!lab) return reply.status(204).send();
    return lab;
  });

  app.post<{ Body: { caseId?: unknown } }>("/api/labs", async (req, reply) => {
    const caseId = req.body?.caseId;
    if (typeof caseId !== "string") return reply.status(400).send({ error: "Informe caseId." });
    return deps.labs.start(caseId);
  });

  app.delete<{ Params: { labId: string } }>("/api/labs/:labId", async (req, reply) => {
    await deps.labs.destroy(req.params.labId);
    return reply.status(204).send();
  });

  app.post<{ Params: { labId: string } }>("/api/labs/:labId/check", async (req) => {
    return deps.labs.check(req.params.labId);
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
