/**
 * Captura de tráfego com Docker de verdade. Precisa de uma imagem com tcpdump:
 *   DOCKER_IT=1 HOMELAB_IT_CAPTURE_IMAGE=homelab-sim/node:1 npx vitest run apps/server/test/traffic.docker.test.ts
 * (qualquer imagem com sh, ip, ping e tcpdump serve, como nicolaka/netshoot).
 */
import type { TrafficEvent, TrafficMessage } from "@homelab/shared";
import { caseToLabSpec, type LabSpec } from "@homelab/shared";
import { loadCases } from "@homelab/shared/loader";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { DockerRuntime } from "../src/docker/runtime.js";
import { LabManager } from "../src/labs.js";
import { TrafficHub } from "../src/traffic.js";

const image = process.env.HOMELAB_IT_CAPTURE_IMAGE;
const enabled = process.env.DOCKER_IT === "1" && Boolean(image);
const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));

describe.skipIf(!enabled)("tráfego ao vivo com Docker de verdade", () => {
  const runtime = new DockerRuntime();
  let labs: LabManager;

  afterAll(async () => {
    await labs?.cleanupAll();
  });

  it("desenha o ping da Marta passando pelo roteador", async () => {
    const base = (await loadCases(casesDir)).find((c) => c.id === "duas-redes")!;
    // Só a topologia do caso; as rotas vêm prontas para o ping atravessar o roteador.
    const spec: LabSpec = {
      ...caseToLabSpec(base),
      setup: [
        { node: "marta", run: "ip route add 10.90.2.0/24 via 10.90.1.1" },
        { node: "planilhas", run: "ip route add 10.90.1.0/24 via 10.90.2.1" },
      ],
      checks: [],
    };
    labs = new LabManager(runtime, new Map([[spec.id, spec]]), image!);
    await labs.cleanupAll();
    const lab = await labs.start(spec.id);

    const hub = new TrafficHub(runtime, labs);
    const got: TrafficEvent[] = [];
    const warnings: string[] = [];
    const off = hub.subscribe(lab.id, (m: TrafficMessage) => {
      if (m.type === "pacote") got.push(m.event);
      if (m.type === "aviso") warnings.push(m.text);
    });
    await new Promise((r) => setTimeout(r, 2500)); // o tcpdump leva um instante para começar a ouvir
    const martha = labs.containerFor(lab.id, "marta");
    await runtime.exec(martha, "ping -c 2 -W 1 10.90.2.10");
    await new Promise((r) => setTimeout(r, 1500));
    off();

    expect(warnings).toEqual([]);
    const pings = got.filter((e) => e.proto === "icmp");
    expect(pings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ from: "marta", to: "roteador", network: "escritorio", label: "ping" }),
        expect.objectContaining({ from: "roteador", to: "planilhas", network: "estoque", label: "ping" }),
        expect.objectContaining({ from: "planilhas", to: "roteador", network: "estoque", label: "resposta" }),
        expect.objectContaining({ from: "roteador", to: "marta", network: "escritorio", label: "resposta" }),
      ]),
    );
  }, 120_000);
});
