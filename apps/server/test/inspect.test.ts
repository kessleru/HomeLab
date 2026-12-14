import { describe, expect, it } from "vitest";
import { parseInspect } from "../src/inspect.js";

// Saída real de uma máquina Alpine (BusyBox), com o iptables da imagem do projeto.
const out = `@@addr
1: lo    inet 127.0.0.1/8 scope host lo\\       valid_lft forever preferred_lft forever
2: eth0    inet 10.10.2.10/24 brd 10.10.2.255 scope global eth0\\       valid_lft forever preferred_lft forever
@@route
default via 10.10.2.1 dev eth0
10.10.2.0/24 dev eth0 scope link  src 10.10.2.10
@@listen
Active Internet connections (only servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State
tcp        0      0 0.0.0.0:8080            0.0.0.0:*               LISTEN
tcp        0      0 0.0.0.0:80              0.0.0.0:*               LISTEN
@@fw
-P INPUT ACCEPT
-A INPUT -p tcp -m tcp --dport 80 -j DROP
@@ps
PID   USER     COMMAND
    1 root     tail -f /dev/null
   23 root     nc -lk -p 80 -e /usr/local/bin/mini-web-handler
   40 root     ps -o pid,user,args
@@df
Filesystem                Size      Used Available Use% Mounted on
overlay                 252.0G     13.8G     58.3G  19% /
tmpfs                    16.0M     16.0M         0 100% /var/log
`;

describe("parseInspect", () => {
  it("lê endereços, rotas, portas, firewall, processos e disco", () => {
    const r = parseInspect(out);
    expect(r.addresses).toEqual([{ iface: "eth0", cidr: "10.10.2.10/24" }]);
    expect(r.routes[0]).toBe("default via 10.10.2.1 dev eth0");
    expect(r.listening.map((l) => l.port)).toEqual(["80", "8080"]);
    expect(r.firewall).toContain("-A INPUT -p tcp -m tcp --dport 80 -j DROP");
    expect(r.processes.map((p) => p.pid)).toEqual(["23"]);
    expect(r.disk).toEqual([
      { mount: "/", size: "252.0G", used: "13.8G", percent: "19%" },
      { mount: "/var/log", size: "16.0M", used: "16.0M", percent: "100%" },
    ]);
  });

  it("diz quando a máquina não tem iptables", () => {
    expect(parseInspect("@@fw\nSEM_IPTABLES\n").firewall).toBeNull();
  });
});
