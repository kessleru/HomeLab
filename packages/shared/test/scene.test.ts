import { describe, expect, it } from "vitest";
import { SceneSchema, linkId, sceneStateAt } from "../src/scene.js";

const base = {
  nodes: [
    { id: "pc", kind: "pc", label: "PC", x: 80, y: 100 },
    { id: "rt", kind: "roteador", label: "Roteador", x: 300, y: 100 },
    { id: "srv", kind: "servidor", label: "Servidor", x: 520, y: 100 },
  ],
  links: [
    { from: "pc", to: "rt" },
    { from: "rt", to: "srv" },
  ],
  hidden: ["srv"],
  steps: [
    { say: "Começo." },
    { say: "O servidor aparece.", show: ["srv"], set: [{ id: "srv", sub: "10.0.0.5" }] },
    { say: "Pacote vai.", packet: { path: ["pc", "rt", "srv"] }, focus: ["pc"] },
  ],
};

describe("motor de cenas", () => {
  it("acumula mostrar e set, e esconde ligação de peça escondida", () => {
    const scene = SceneSchema.parse(base);
    const s0 = sceneStateAt(scene, 0);
    expect(s0.visible.has("srv")).toBe(false);
    expect(s0.visible.has(linkId({ from: "rt", to: "srv" }))).toBe(false);
    const s1 = sceneStateAt(scene, 1);
    expect(s1.visible.has("srv")).toBe(true);
    expect(s1.nodes.get("srv")?.sub).toBe("10.0.0.5");
    const s2 = sceneStateAt(scene, 2);
    expect(s2.nodes.get("srv")?.sub).toBe("10.0.0.5");
    expect(s2.focus.has("pc")).toBe(true);
    expect(s2.packet?.path).toEqual(["pc", "rt", "srv"]);
    expect(sceneStateAt(scene, 99).say).toBe("Pacote vai.");
  });

  it("recusa pacote por caminho sem ligação, com mensagem que diz o que falta", () => {
    const r = SceneSchema.safeParse({ ...base, steps: [{ say: "x", packet: { path: ["pc", "srv"] } }] });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("não há ligação entre pc e srv");
  });

  it("recusa ids desconhecidos e repetidos", () => {
    const r = SceneSchema.safeParse({
      ...base,
      nodes: [...base.nodes, { id: "pc", kind: "pc", label: "outro", x: 0, y: 0 }],
      steps: [{ say: "x", focus: ["nada"] }],
    });
    expect(r.success).toBe(false);
    const text = JSON.stringify(r.error?.issues);
    expect(text).toContain("id repetido: pc");
    expect(text).toContain("id desconhecido: nada");
  });
});
