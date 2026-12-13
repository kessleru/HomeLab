import { loadCases } from "@homelab/shared/loader";
import { buildApp } from "./app.js";
import { config } from "./config.js";
import { DockerRuntime } from "./docker/runtime.js";
import { LabManager } from "./labs.js";

async function main(): Promise<void> {
  const cases = await loadCases(config.casesDir);
  const runtime = new DockerRuntime();
  const labs = new LabManager(runtime, new Map(cases.map((c) => [c.id, c])), config.nodeImage);

  if (await runtime.ping()) {
    // Restos de uma execução anterior que caiu sem limpar.
    await labs.cleanupAll();
  } else {
    console.warn("⚠ Docker não está respondendo. A interface abre, mas os labs não vão subir.");
  }

  const app = await buildApp({
    cases,
    runtime,
    labs,
    image: config.nodeImage,
    webDist: config.webDist,
    logger: true,
  });

  let closing = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (closing) return;
    closing = true;
    app.log.info(`${signal} recebido: derrubando labs e saindo.`);
    await labs.cleanupAll().catch(() => undefined);
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  await app.listen({ port: config.port, host: config.host });
  console.log(`\n  Homelab Sim rodando em http://${config.host}:${config.port}\n  ${cases.length} casos carregados.\n`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
