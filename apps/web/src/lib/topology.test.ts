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

describe("desenho de todos os casos", () => {
  // Tamanhos aproximados dos cartões como o navegador desenha (min-w 200, uma linha por placa).
  const deviceBox = (label: string, ports: number, x: number, y: number) => {
    const w = Math.max(200, 96 + label.length * 8.2);
    return { left: x, top: y, right: x + w, bottom: y + 92 + ports * 20 };
  };
  const netBox = (label: string, x: number, y: number) => {
    const w = Math.max(168, 32 + label.length * 7);
    return { left: x, top: y, right: x + w, bottom: y + 46 };
  };
  type Box = ReturnType<typeof netBox>;
  const inside = (p: { x: number; y: number }, b: Box, m: number) =>
    p.x > b.left + m && p.x < b.right - m && p.y > b.top + m && p.y < b.bottom - m;

  it("nenhum cartão encosta em outro e nenhum cabo atravessa outra máquina", async () => {
    const { getBezierPath, Position } = await import("@xyflow/react");
    const cases = await loadCases(casesDir);
    const problems: string[] = [];
    for (const c of cases.map(toPublic)) {
      const { nodes, edges } = buildTopology(c);
      const boxes = new Map<string, Box>();
      for (const n of nodes) {
        if (n.type === "network") boxes.set(n.id, netBox(String(n.data.label), n.position.x, n.position.y));
        else {
          const d = n.data as { label: string; ports: unknown[] };
          boxes.set(n.id, deviceBox(d.label, d.ports.length, n.position.x, n.position.y));
        }
      }
      const ids = [...boxes.keys()];
      for (let i = 0; i < ids.length; i++)
        for (let j = i + 1; j < ids.length; j++) {
          const a = boxes.get(ids[i]!)!;
          const b = boxes.get(ids[j]!)!;
          if (a.left < b.right + 8 && b.left < a.right + 8 && a.top < b.bottom + 8 && b.top < a.bottom + 8)
            problems.push(`${c.id}: ${ids[i]} encosta em ${ids[j]}`);
        }
      for (const e of edges) {
        const s = boxes.get(e.source)!;
        const t = boxes.get(e.target)!;
        const up = e.sourceHandle === "net-up";
        const [path] = getBezierPath({
          sourceX: (s.left + s.right) / 2,
          sourceY: up ? s.top : s.bottom,
          sourcePosition: up ? Position.Top : Position.Bottom,
          targetX: (t.left + t.right) / 2,
          targetY: up ? t.bottom : t.top,
          targetPosition: up ? Position.Bottom : Position.Top,
        });
        const [p0, p1, p2, p3] = [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => ({ x: +m[1]!, y: +m[2]! }));
        for (let k = 1; k < 20; k++) {
          const u = k / 20;
          const v = 1 - u;
          const pt = {
            x: v ** 3 * p0!.x + 3 * v * v * u * p1!.x + 3 * v * u * u * p2!.x + u ** 3 * p3!.x,
            y: v ** 3 * p0!.y + 3 * v * v * u * p1!.y + 3 * v * u * u * p2!.y + u ** 3 * p3!.y,
          };
          const hit = ids.find((id) => id !== e.source && id !== e.target && inside(pt, boxes.get(id)!, 4));
          if (hit) {
            problems.push(`${c.id}: cabo ${e.id} atravessa ${hit}`);
            break;
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
