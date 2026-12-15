import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../../../", import.meta.url));

export const config = {
  port: Number(process.env.PORT ?? 4300),
  /** Só escuta na própria máquina: o lab nunca fica exposto na rede. */
  host: process.env.HOST ?? "127.0.0.1",
  casesDir: resolve(process.env.HOMELAB_CASES_DIR ?? resolve(root, "cases")),
  lessonsDir: resolve(process.env.HOMELAB_LESSONS_DIR ?? resolve(root, "lessons")),
  challengesDir: resolve(process.env.HOMELAB_CHALLENGES_DIR ?? resolve(root, "challenges")),
  sceneExamplesDir: resolve(root, "docs/cenas"),
  webDist: resolve(root, "apps/web/dist"),
  nodeImage: process.env.HOMELAB_NODE_IMAGE ?? "homelab-sim/node:1",
};
