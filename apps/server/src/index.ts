import { checkCaseLessons, loadCases, loadChallenges, loadLessons, loadSceneExamples } from "@homelab/shared/loader";
import { caseToLabSpec, challengeToLabSpec, lessonToLabSpec } from "@homelab/shared";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildApp } from "./app.js";
import { config } from "./config.js";
import { DockerRuntime } from "./docker/runtime.js";
import { LabManager } from "./labs.js";

async function main(): Promise<void> {
  const cases = await loadCases(config.casesDir);
  const lessons = await loadLessons(config.lessonsDir);
  checkCaseLessons(cases, lessons);
  const challenges = await loadChallenges(config.challengesDir);
  const sceneExamples = await loadSceneExamples(config.sceneExamplesDir);
  const runtime = new DockerRuntime();
  const specs = [
    ...cases.map(caseToLabSpec),
    ...lessons.flatMap((l) => lessonToLabSpec(l) ?? []),
    ...challenges.map(challengeToLabSpec),
  ];
  const labs = new LabManager(runtime, new Map(specs.map((s) => [s.id, s])), config.nodeImage);

  startGuardian();

  if ((await runtime.status()) === "ok") {
    // Restos de uma execução anterior que caiu sem limpar.
    await labs.cleanupAll();
  } else {
    console.warn("⚠ Docker não está respondendo. A interface abre, mas os labs não vão subir.");
  }

  const app = await buildApp({
    cases,
    lessons,
    challenges,
    sceneExamples,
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

  try {
    await app.listen({ port: config.port, host: config.host });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EADDRINUSE") {
      console.error(
        `A porta ${config.port} já está em uso. Feche o outro programa ou rode com outra porta: PORT=4301 npm start`,
      );
      await labs.cleanupAll().catch(() => undefined);
      process.exit(1);
    }
    throw err;
  }
  console.log(`\n  Homelab Sim rodando em http://${config.host}:${config.port}\n  ${cases.length} casos carregados.\n`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

/**
 * Sobe o guardião em outro grupo de processos: se este servidor morrer sem conseguir limpar
 * (Ctrl+C no dev, kill -9), ele apaga os containers e redes do Homelab Sim.
 */
function startGuardian(): void {
  if (process.env.HOMELAB_NO_GUARDIAN) return;
  const script = fileURLToPath(new URL("../guardian.mjs", import.meta.url));
  const child = spawn(process.execPath, [script], { detached: true, stdio: ["pipe", "ignore", "ignore"] });
  child.unref();
  // O pipe fica aberto enquanto este processo viver, mas não impede o Node de sair.
  (child.stdin as unknown as { unref?: () => void } | null)?.unref?.();
}
