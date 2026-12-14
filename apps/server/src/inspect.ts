import type { NodeInspect } from "@homelab/shared";

/**
 * Script que roda dentro da máquina e imprime cada parte separada por uma linha "@@nome".
 * Usa só o que existe no BusyBox, com o iptables e o ss quando a imagem tem.
 */
export const INSPECT_SCRIPT = [
  "echo @@addr; ip -4 -o addr show 2>/dev/null",
  "echo @@route; ip route 2>/dev/null",
  "echo @@listen; netstat -ltnu 2>/dev/null",
  "echo @@fw; command -v iptables >/dev/null 2>&1 && iptables -S 2>/dev/null || echo SEM_IPTABLES",
  "echo @@ps; ps -o pid,user,args 2>/dev/null",
  "echo @@df; df -h 2>/dev/null",
].join("; ");

// Processos que o próprio app roda dentro da máquina e que só atrapalham a leitura.
const NOISE = [/^ps -o/, /^sh -c echo @@addr/, /^tail -f \/dev\/null$/, /^\/sbin\/docker-init /];

export function parseInspect(out: string): NodeInspect {
  const parts = new Map<string, string[]>();
  let cur = "";
  for (const line of out.split("\n")) {
    const m = /^@@(\w+)$/.exec(line.trim());
    if (m) {
      cur = m[1]!;
      parts.set(cur, []);
    } else if (cur && line.trim()) parts.get(cur)!.push(line);
  }
  const get = (k: string) => parts.get(k) ?? [];

  const addresses = get("addr")
    .map((l) => /^\d+:\s+(\S+)\s+inet\s+(\S+)/.exec(l))
    .filter((m): m is RegExpExecArray => Boolean(m) && m![1] !== "lo")
    .map((m) => ({ iface: m[1]!, cidr: m[2]! }));

  const listening = get("listen")
    .map((l) => l.trim().split(/\s+/))
    .filter((c) => /^(tcp|udp)$/.test(c[0] ?? "") && c[3])
    .map((c) => {
      const local = c[3]!;
      const i = local.lastIndexOf(":");
      return { proto: c[0]!, address: local.slice(0, i), port: local.slice(i + 1) };
    })
    // 127.0.0.11 é o DNS embutido do Docker, que não faz parte do lab.
    .filter((l) => l.address !== "127.0.0.11")
    .sort((a, b) => Number(a.port) - Number(b.port));

  const fwLines = get("fw");
  const firewall = fwLines.includes("SEM_IPTABLES") ? null : fwLines;

  const processes = get("ps")
    .slice(1)
    .map((l) => /^\s*(\d+)\s+(\S+)\s+(.*)$/.exec(l))
    .filter((m): m is RegExpExecArray => Boolean(m))
    .map((m) => ({ pid: m[1]!, user: m[2]!, command: m[3]!.trim() }))
    .filter((p) => !NOISE.some((r) => r.test(p.command)) && !p.command.startsWith("sh -c echo @@"));

  const disk = get("df")
    .slice(1)
    .map((l) => l.trim().split(/\s+/))
    .filter((c) => c.length >= 6)
    .map((c) => ({ size: c[1]!, used: c[2]!, percent: c[4]!, mount: c[5]! }))
    .filter((d) => d.mount === "/" || /^\/(var|srv|dados|home|tmp|backups)/.test(d.mount));

  return { addresses, routes: get("route").map((r) => r.trim()), listening, firewall, processes, disk };
}
