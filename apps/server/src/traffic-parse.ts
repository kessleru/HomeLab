/**
 * Lê uma linha do `tcpdump -l -n -e -tt -i any` e devolve o que importa para desenhar o pacote.
 * Exemplo de linha (capturada num lab de verdade):
 *   1797240963.471213 eth0  In  ifindex 2 3a:89:d5:4a:c5:9b ethertype IPv4 (0x0800), length 104:
 *   172.18.0.2 > 172.18.0.3: ICMP echo request, id 56584, seq 1, length 64
 */
export interface ParsedPacket {
  t: number;
  iface: string;
  /** In: chegou para esta máquina; B: broadcast (ARP, por exemplo). */
  dir: "In" | "B";
  srcMac: string;
  proto: "icmp" | "tcp" | "udp" | "dns" | "arp" | "outro";
  label: string;
  text: string;
}

const HEAD = /^(\d+\.\d+)\s+(\S+)\s+(In|B)\s+ifindex \d+\s+([0-9a-f:]{17})\s+ethertype (\S+) \(0x[0-9a-f]+\), length \d+: (.*)$/i;

const TCP_FLAGS: Record<string, string> = {
  S: "SYN, abrindo conexão",
  "S.": "SYN-ACK, aceitando a conexão",
  ".": "ACK",
  "P.": "dados",
  "F.": "FIN, fechando",
  R: "RST, conexão recusada",
  "R.": "RST, conexão recusada",
};

function hostPort(addr: string): { ip: string; port?: string } {
  const parts = addr.split(".");
  if (parts.length === 5) return { ip: parts.slice(0, 4).join("."), port: parts[4] };
  return { ip: addr };
}

export function parseTcpdumpLine(line: string): ParsedPacket | null {
  const m = HEAD.exec(line.trim());
  if (!m) return null;
  const [, ts, iface, dir, mac, ethertype, rest] = m as unknown as [string, string, string, "In" | "B", string, string, string];
  if (iface === "lo") return null;
  const base = { t: Math.round(Number(ts) * 1000), iface, dir, srcMac: mac.toLowerCase() };

  if (ethertype === "ARP") {
    const req = /Request who-has ([^\s,]+) tell ([^\s,]+)/.exec(rest);
    if (req) return { ...base, proto: "arp", label: "ARP", text: `ARP: quem tem ${req[1]}? (pergunta ${req[2]})` };
    const rep = /Reply ([^\s,]+) is-at ([0-9a-f:]{17})/i.exec(rest);
    if (rep) return { ...base, proto: "arp", label: "ARP", text: `ARP: ${rep[1]} está em ${rep[2]}` };
    return { ...base, proto: "arp", label: "ARP", text: "ARP" };
  }
  if (ethertype !== "IPv4") return null;

  const ip = /^(\S+) > (\S+?):\s*(.*)$/.exec(rest);
  if (!ip) return null;
  const src = hostPort(ip[1]!);
  const dst = hostPort(ip[2]!);
  const body = ip[3]!;
  const route = `${src.ip} → ${dst.ip}`;

  if (body.startsWith("ICMP")) {
    if (body.includes("echo request")) return { ...base, proto: "icmp", label: "ping", text: `${route}: ping (ICMP echo request)` };
    if (body.includes("echo reply")) return { ...base, proto: "icmp", label: "resposta", text: `${route}: resposta do ping (ICMP echo reply)` };
    const unreach = /ICMP (.+?unreachable)/.exec(body);
    if (unreach) return { ...base, proto: "icmp", label: "inalcançável", text: `${route}: ICMP ${unreach[1]}` };
    return { ...base, proto: "icmp", label: "ICMP", text: `${route}: ${body.split(",")[0]}` };
  }

  const flags = /^Flags \[([^\]]+)\]/.exec(body);
  if (flags) {
    const f = flags[1]!;
    const what = TCP_FLAGS[f] ?? `flags ${f}`;
    const short = f === "S" ? "SYN" : f === "S." ? "SYN-ACK" : f.startsWith("R") ? "RST" : f.startsWith("F") ? "FIN" : f === "P." ? "dados" : "ACK";
    return { ...base, proto: "tcp", label: `:${dst.port ?? "?"} ${short}`, text: `${src.ip}:${src.port} → ${dst.ip}:${dst.port}: TCP ${what}` };
  }

  if (src.port === "53" || dst.port === "53") {
    const q = /\s(A{1,4}|PTR|CNAME|MX|TXT)\? (\S+?)\.? \(/.exec(` ${body}`);
    if (q) return { ...base, proto: "dns", label: "DNS", text: `${route}: DNS, qual o IP de ${q[2]}?` };
    return { ...base, proto: "dns", label: "DNS", text: `${route}: resposta do DNS` };
  }

  if (/UDP/.test(body) || dst.port) {
    return { ...base, proto: "udp", label: `UDP :${dst.port ?? "?"}`, text: `${src.ip}:${src.port} → ${dst.ip}:${dst.port}: UDP` };
  }
  return { ...base, proto: "outro", label: "IP", text: `${route}: ${body.slice(0, 60)}` };
}
