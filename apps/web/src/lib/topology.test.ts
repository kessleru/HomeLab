import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadCases } from "@homelab/shared/loader";
import { toPublic } from "@homelab/shared";
import { buildTopology, routeBetween } from "./topology";

const casesDir = fileURLToPath(new URL("../../../../cases", import.meta.url));

describe("buildTopology", () => {
  it("cria um cabo por interface e um switch por rede", async () => {
    const cases = await loadCases(casesDir);
    const padaria = toPublic(cases.find((c) => c.id === "padaria-firewall")!);
    const { nodes, edges } = buildTopology(padaria);

    expect(nodes.filter((n) => n.type === "network").map((n) => n.id)).toEqual(["net:lan", "net:dmz"]);
    expect(edges.map((e) => `${e.source}->${e.target}`)).toEqual([
      "cliente->net:lan",
      "roteador->net:lan",
      "roteador->net:dmz",
      "web->net:dmz",
    ]);
    const lan = nodes.find((n) => n.id === "net:lan")!;
    expect(lan.position).toEqual({ x: 170, y: 330 });
  });

  it("calcula o caminho do pacote cabo a cabo, passando pelo roteador", async () => {
    const cases = await loadCases(casesDir);
    const padaria = toPublic(cases.find((c) => c.id === "padaria-firewall")!);
    expect(routeBetween(padaria, "cliente", "web")).toEqual([
      { edgeId: "cliente:eth0", reverse: false, arrive: "net:lan" },
      { edgeId: "roteador:eth0", reverse: true, arrive: "roteador" },
      { edgeId: "roteador:eth1", reverse: false, arrive: "net:dmz" },
      { edgeId: "web:eth0", reverse: true, arrive: "web" },
    ]);
  });

  it("todo fluxo dos casos tem caminho e o ponto de parada está nele", async () => {
    for (const c of await loadCases(casesDir)) {
      if (!c.flow) continue;
      const hops = routeBetween(toPublic(c), c.flow.from, c.flow.to);
      expect(hops.length, c.id).toBeGreaterThan(0);
      const stops = [c.flow.from, ...hops.map((h) => h.arrive)];
      const stop = c.networks.some((n) => n.id === c.flow!.stopsAt) ? `net:${c.flow.stopsAt}` : c.flow.stopsAt;
      expect(stops, c.id).toContain(stop);
    }
  });

  it("toda ponta de cabo existe", async () => {
    for (const c of await loadCases(casesDir)) {
      const { nodes, edges } = buildTopology(toPublic(c));
      const ids = new Set(nodes.map((n) => n.id));
      for (const e of edges) {
        expect(ids.has(e.source), `${c.id}: ${e.source}`).toBe(true);
        expect(ids.has(e.target), `${c.id}: ${e.target}`).toBe(true);
      }
    }
  });
});
