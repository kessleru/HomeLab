import { caseToLabSpec } from "@homelab/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { loadCases } from "@homelab/shared/loader";
import { buildApp } from "../src/app.js";
import { LabManager } from "../src/labs.js";
import { FakeRuntime } from "./fake-runtime.js";

const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));
let app: FastifyInstance;
let runtime: FakeRuntime;

beforeEach(async () => {
  const cases = await loadCases(casesDir);
  runtime = new FakeRuntime();
  const labs = new LabManager(runtime, new Map(cases.map((c) => [c.id, caseToLabSpec(c)])), "homelab-sim/node:1");
  app = await buildApp({ cases, runtime, labs, image: "homelab-sim/node:1" });
});

afterEach(async () => {
  await app.close();
});

describe("API", () => {
  it("lista casos sem setup nem verificações", async () => {
    const res = await app.inject({ method: "GET", url: "/api/cases" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as Array<Record<string, unknown>>;
    expect(body.length).toBeGreaterThanOrEqual(4);
    expect(body[0]).not.toHaveProperty("setup");
    expect(body[0]).not.toHaveProperty("checks");
  });

  it("detalhe do caso esconde os comandos", async () => {
    const res = await app.inject({ method: "GET", url: "/api/cases/padaria-firewall" });
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain("iptables -A");
    expect((await app.inject({ method: "GET", url: "/api/cases/nada" })).statusCode).toBe(404);
  });

  it("health informa Docker e imagem", async () => {
    runtime.images.clear();
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.json()).toMatchObject({ ok: false, docker: true, imageAvailable: false });
  });

  it("fluxo completo: subir, verificar, derrubar", async () => {
    const up = await app.inject({ method: "POST", url: "/api/labs", payload: { caseId: "nome-errado" } });
    expect(up.statusCode).toBe(200);
    const lab = up.json() as { id: string; status: string };
    expect(lab.status).toBe("pronto");

    runtime.onExec = () => ({ stdout: "Padaria Pão Quente" });
    const check = await app.inject({ method: "POST", url: `/api/labs/${lab.id}/check` });
    expect(check.json()).toMatchObject({ passed: true });

    expect((await app.inject({ method: "GET", url: "/api/labs/current" })).statusCode).toBe(200);
    expect((await app.inject({ method: "DELETE", url: `/api/labs/${lab.id}` })).statusCode).toBe(204);
    expect((await app.inject({ method: "GET", url: "/api/labs/current" })).statusCode).toBe(204);
  });

  it("erros chegam em português com o código certo", async () => {
    expect((await app.inject({ method: "POST", url: "/api/labs", payload: {} })).statusCode).toBe(400);
    const missing = await app.inject({ method: "POST", url: "/api/labs", payload: { caseId: "nada" } });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({ error: "Lab não encontrado: nada" });
    const old = await app.inject({ method: "POST", url: "/api/labs/velho/check" });
    expect(old.statusCode).toBe(404);
  });
});
