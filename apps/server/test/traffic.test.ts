import type { TrafficMessage } from "@homelab/shared";
import { describe, expect, it } from "vitest";
import type { LabManager } from "../src/labs.js";
import { TrafficHub } from "../src/traffic.js";
import { FakeRuntime } from "./fake-runtime.js";

const MAC_A = "02:42:0a:00:00:0a";
const MAC_R = "02:42:0a:00:00:01";

function setup() {
  const runtime = new FakeRuntime();
  // Cada máquina diz quais placas tem (placa, MAC, IP), como o script do hub pede.
  runtime.onExec = (call) => {
    if (call.script.includes("/sys/class/net")) {
      if (call.container === "c-marta") return { stdout: `eth0 ${MAC_A} 10.90.1.10\n` };
      if (call.container === "c-roteador") return { stdout: `eth0 ${MAC_R} 10.90.1.1\neth1 02:42:0a:00:01:01 10.90.2.1\n` };
    }
    return {};
  };
  runtime.streamLines["c-roteador"] = [
    `1797240963.471213 eth0  In  ifindex 2 ${MAC_A} ethertype IPv4 (0x0800), length 104: 10.90.1.10 > 10.90.2.10: ICMP echo request, id 1, seq 1, length 64`,
    "tcpdump: listening on any",
  ];
  const labs = {
    captureTargets: () => [
      { nodeId: "marta", container: "c-marta", ips: { "10.90.1.10": "escritorio" } },
      { nodeId: "roteador", container: "c-roteador", ips: { "10.90.1.1": "escritorio", "10.90.2.1": "estoque" } },
    ],
  } as unknown as LabManager;
  return { runtime, hub: new TrafficHub(runtime, labs) };
}

describe("TrafficHub", () => {
  it("transforma a linha do tcpdump num salto de uma máquina para outra", async () => {
    const { hub } = setup();
    const got: TrafficMessage[] = [];
    const off = hub.subscribe("lab1", (m) => got.push(m));
    await new Promise((r) => setTimeout(r, 20));
    off();
    expect(got).toEqual([
      {
        type: "pacote",
        event: expect.objectContaining({ from: "marta", to: "roteador", network: "escritorio", proto: "icmp", label: "ping" }),
      },
    ]);
  });

  it("avisa quando a imagem não tem tcpdump", async () => {
    const { runtime, hub } = setup();
    runtime.onExec = (call) => (call.script.startsWith("command -v tcpdump") ? { exitCode: 1 } : {});
    const got: TrafficMessage[] = [];
    const off = hub.subscribe("lab1", (m) => got.push(m));
    await new Promise((r) => setTimeout(r, 20));
    off();
    expect(got[0]).toMatchObject({ type: "aviso" });
    expect((got[0] as { text: string }).text).toContain("npm run image");
  });

  it("desligar uma sessão não mata a captura da sessão seguinte", async () => {
    const { runtime, hub } = setup();
    const off1 = hub.subscribe("lab1", () => undefined);
    off1();
    const off2 = hub.subscribe("lab1", () => undefined);
    await new Promise((r) => setTimeout(r, 20));
    const kills = runtime.execs.filter((c) => c.script.includes("kill $("));
    expect(kills.length).toBeGreaterThan(0);
    expect(kills.every((c) => c.script.includes("captura-1.pid"))).toBe(true);
    off2();
  });
});
