import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { loadLessons, loadSceneExamples } from "../src/loader.js";
import type { Scene } from "../src/scene.js";

// Mesmas medidas do SceneView: caixa com 60 de altura e etiqueta de ligação com ~7,2 px por letra.
const NODE_H = 60;
const labelWidth = (t: string) => t.length * 7.2 + 16;
const root = resolve(import.meta.dirname, "../../..");

async function scenes(): Promise<{ where: string; scene: Scene }[]> {
  const out: { where: string; scene: Scene }[] = [];
  for (const l of await loadLessons(resolve(root, "lessons"))) {
    l.pages.forEach((p, pi) =>
      p.blocks.forEach((b, bi) => {
        if (b.type === "scene") out.push({ where: `${l.id} página ${pi + 1} bloco ${bi + 1}`, scene: b.scene });
      }),
    );
  }
  for (const e of await loadSceneExamples(resolve(root, "docs/cenas"))) out.push({ where: `docs/cenas ${e.id}`, scene: e.scene });
  return out;
}

/** Distância entre as bordas de duas caixas ao longo da reta entre os centros (mesma conta do desenho). */
function gap(a: Scene["nodes"][number], b: Scene["nodes"][number]): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const cut = (n: typeof a) => {
    const hw = n.w / 2 + 4;
    const hh = NODE_H / 2 + 4;
    const t = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
    return len * t;
  };
  return len - cut(a) - cut(b);
}

describe("desenho das cenas", async () => {
  const all = await scenes();

  it("nenhuma caixa sai da área da cena nem encosta em outra", () => {
    const problems: string[] = [];
    for (const { where, scene } of all) {
      for (const n of scene.nodes) {
        if (n.x - n.w / 2 < 0 || n.x + n.w / 2 > scene.width || n.y - NODE_H / 2 < 0 || n.y + NODE_H / 2 > scene.height) {
          problems.push(`${where}: "${n.id}" sai da área da cena`);
        }
      }
      scene.nodes.forEach((a, i) =>
        scene.nodes.slice(i + 1).forEach((b) => {
          const overlapX = Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 8;
          const overlapY = Math.abs(a.y - b.y) < NODE_H + 8;
          if (overlapX && overlapY) problems.push(`${where}: "${a.id}" e "${b.id}" se encostam`);
        }),
      );
    }
    expect(problems).toEqual([]);
  });

  it("toda ligação tem espaço para aparecer, com folga para a etiqueta", () => {
    const problems: string[] = [];
    for (const { where, scene } of all) {
      const byId = new Map(scene.nodes.map((n) => [n.id, n]));
      for (const l of scene.links) {
        const g = gap(byId.get(l.from)!, byId.get(l.to)!);
        if (g < 24) problems.push(`${where}: a ligação ${l.from}-${l.to} fica curta demais (${Math.round(g)} px)`);
        else if (l.label && g < labelWidth(l.label) + 12) {
          problems.push(`${where}: a etiqueta "${l.label}" não cabe na ligação ${l.from}-${l.to} (${Math.round(g)} px)`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
