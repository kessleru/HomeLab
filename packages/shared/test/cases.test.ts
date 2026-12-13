import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadCases, parseCase, CaseLoadError } from "../src/loader.js";
import { gatewayFor, ipInSubnet, toPublic } from "../src/schema.js";

const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));

describe("casos do repositório", () => {
  it("todos os casos são válidos e têm ids únicos", async () => {
    const cases = await loadCases(casesDir);
    expect(cases.length).toBeGreaterThanOrEqual(4);
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
  });

  it("todo caso tem as três camadas de dica e pelo menos uma verificação", async () => {
    for (const c of await loadCases(casesDir)) {
      expect(c.hints.map((h) => h.layer), c.id).toEqual(["metodo", "onde", "comando"]);
      expect(c.checks.length, c.id).toBeGreaterThan(0);
    }
  });

  it("casos inspirados em incidentes reais citam a fonte", async () => {
    for (const c of await loadCases(casesDir)) {
      if (!c.classic) expect(c.inspiredBy?.sources.length, c.id).toBeGreaterThan(0);
    }
  });

  it("a versão pública não expõe comandos de setup nem de verificação", async () => {
    const [c] = await loadCases(casesDir);
    const pub = toPublic(c!);
    const json = JSON.stringify(pub);
    expect(json).not.toContain("iptables -A");
    expect(pub.checks[0]).toEqual({ id: c!.checks[0]!.id, description: c!.checks[0]!.description });
    expect("setup" in pub).toBe(false);
  });
});

describe("validação do schema", () => {
  const base = `
id: teste
title: Teste
level: iniciante
area: redes
minutes: 5
story: história
objective: objetivo
concept: { title: c, body: b }
networks: [{ id: lan, label: LAN, subnet: 10.0.0.0/24 }]
nodes:
  - { id: a, label: A, kind: pc, position: { x: 0, y: 0 }, interfaces: [{ network: lan, ip: 10.0.0.5 }] }
hints: [{ layer: metodo, text: dica }]
checks: [{ id: ok, description: ok, node: a, run: "true" }]
postmortem: { questions: [por quê?] }
`;

  it("aceita um caso mínimo e aplica valores padrão", () => {
    const c = parseCase(base);
    expect(c.classic).toBe(false);
    expect(c.checks[0]!.expect.exitCode).toBe(0);
    expect(c.checks[0]!.timeoutSec).toBe(10);
  });

  it("recusa IP fora da sub-rede", () => {
    expect(() => parseCase(base.replace("10.0.0.5", "10.0.1.5"))).toThrow(/fora da sub-rede/);
  });

  it("recusa o IP reservado ao Docker", () => {
    expect(() => parseCase(base.replace("10.0.0.5", "10.0.0.254"))).toThrow(/reservado/);
  });

  it("recusa verificação apontando para nó inexistente", () => {
    expect(() => parseCase(base.replace("node: a, run", "node: b, run"))).toThrow(/nó inexistente/);
  });

  it("explica YAML quebrado", () => {
    try {
      parseCase("id: [", "x.yaml");
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(CaseLoadError);
      expect((err as Error).message).toContain("x.yaml");
    }
  });
});

describe("utilitários de IP", () => {
  it("calcula gateway e pertença à sub-rede", () => {
    expect(gatewayFor("10.10.1.0/24")).toBe("10.10.1.254");
    expect(gatewayFor("172.20.0.0/16")).toBe("172.20.255.254");
    expect(ipInSubnet("10.10.1.7", "10.10.1.0/24")).toBe(true);
    expect(ipInSubnet("10.10.2.7", "10.10.1.0/24")).toBe(false);
  });
});
