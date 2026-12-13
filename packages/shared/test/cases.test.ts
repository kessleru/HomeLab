import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadCases, parseCase, CaseLoadError } from "../src/loader.js";
import { gatewayFor, ipInSubnet, toDebrief, toPublic } from "../src/schema.js";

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

  it("a versão pública não entrega a resposta", async () => {
    for (const c of await loadCases(casesDir)) {
      const pub = toPublic(c);
      const json = JSON.stringify(pub);
      expect(pub.checks[0]).toEqual({ id: c.checks[0]!.id, description: c.checks[0]!.description });
      for (const key of ["setup", "explanation", "mistakes"]) expect(key in pub, `${c.id}.${key}`).toBe(false);
      expect(Object.keys(pub.postmortem), c.id).toEqual(["questions"]);
      if (pub.flow) expect("reason" in pub.flow, c.id).toBe(false);
      for (const step of c.explanation) expect(json, c.id).not.toContain(step);
      for (const step of c.setup.filter((st) => st.run.length > 40)) expect(json, c.id).not.toContain(step.run.trim());
    }
  });

  it("o retorno pós-solução traz explicação, erros comuns e o porquê do fluxo", async () => {
    for (const c of await loadCases(casesDir)) {
      const d = toDebrief(c);
      expect(d.explanation, c.id).toEqual(c.explanation);
      if (c.flow) expect(d.flowReason, c.id).toBe(c.flow.reason);
    }
  });

  it("todo caso tem conteúdo para aprender, não só para resolver", async () => {
    for (const c of await loadCases(casesDir)) {
      expect(c.explanation.length, `${c.id}: explanation`).toBeGreaterThanOrEqual(3);
      expect(c.toolbox.length, `${c.id}: toolbox`).toBeGreaterThanOrEqual(4);
      if (c.kind === "consertar") expect(c.mistakes.length, `${c.id}: mistakes`).toBeGreaterThanOrEqual(2);
      expect(c.concept.more ?? c.concept.links.length, `${c.id}: para ir além`).toBeTruthy();
      expect(c.predict, `${c.id}: predict faz uma pergunta`).toContain("?");
      // Toda flag usada num comando da caixa de ferramentas aparece explicada no texto.
      for (const t of c.toolbox) {
        for (const flag of t.cmd.match(/(?<=\s)-{1,2}[a-zA-Z][\w-]*/g) ?? []) {
          if (flag === "-") continue;
          const letters = flag.startsWith("--") ? [flag] : [...flag.slice(1)].filter((l) => /[a-zA-Z]/.test(l)).map((l) => `-${l}`);
          for (const f of letters) {
            const explained = t.what.includes(f) || t.what.includes(flag);
            expect(explained, `${c.id}: "${t.cmd}" não explica ${f}`).toBe(true);
          }
        }
      }
    }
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
predict: o que acontece?
toolbox: [{ cmd: ls, what: lista }]
explanation: [um, dois]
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
    expect(c.kind).toBe("consertar");
    expect(c.mistakes).toEqual([]);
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
