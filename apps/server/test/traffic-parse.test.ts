import { describe, expect, it } from "vitest";
import { parseTcpdumpLine } from "../src/traffic-parse.js";

// Linhas copiadas de uma captura de verdade (tcpdump 4.99, -l -n -e -tt -i any -Q in).
const ping =
  "1797240963.471213 eth0  In  ifindex 2 3a:89:d5:4a:c5:9b ethertype IPv4 (0x0800), length 104: 172.18.0.2 > 172.18.0.3: ICMP echo request, id 56584, seq 1, length 64";
const syn =
  "1797240964.561799 eth0  In  ifindex 2 3a:89:d5:4a:c5:9b ethertype IPv4 (0x0800), length 80: 172.18.0.2.43470 > 172.18.0.3.80: Flags [S], seq 2651770404, win 64240, length 0";
const arp =
  "1797240963.470963 eth0  B   ifindex 2 3a:89:d5:4a:c5:9b ethertype ARP (0x0806), length 48: Request who-has 172.18.0.3 tell 172.18.0.2, length 28";

describe("parseTcpdumpLine", () => {
  it("entende ping, TCP e ARP", () => {
    expect(parseTcpdumpLine(ping)).toMatchObject({ iface: "eth0", dir: "In", srcMac: "3a:89:d5:4a:c5:9b", proto: "icmp", label: "ping" });
    expect(parseTcpdumpLine(syn)).toMatchObject({ proto: "tcp", label: ":80 SYN" });
    expect(parseTcpdumpLine(syn)?.text).toContain("172.18.0.2:43470 → 172.18.0.3:80");
    expect(parseTcpdumpLine(arp)).toMatchObject({ dir: "B", proto: "arp", text: "ARP: quem tem 172.18.0.3? (pergunta 172.18.0.2)" });
  });

  it("ignora a placa lo e linhas que não são de pacote", () => {
    expect(parseTcpdumpLine(ping.replace(" eth0 ", " lo ")))
      .toBeNull();
    expect(parseTcpdumpLine("tcpdump: verbose output suppressed")).toBeNull();
  });

  it("mostra a pergunta do DNS", () => {
    const dns =
      "1797240965.000001 eth0  In  ifindex 2 3a:89:d5:4a:c5:9b ethertype IPv4 (0x0800), length 73: 10.30.1.10.41234 > 10.30.1.53.53: 5287+ A? vitrine.local. (31)";
    expect(parseTcpdumpLine(dns)).toMatchObject({ proto: "dns", text: "10.30.1.10 → 10.30.1.53: DNS, qual o IP de vitrine.local?" });
  });
});
