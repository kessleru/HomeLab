import type { TrafficEvent, TrafficMessage } from "@homelab/shared";
import type { Runtime } from "./docker/runtime.js";
import type { LabManager } from "./labs.js";
import { parseTcpdumpLine } from "./traffic-parse.js";

/** Quantos pacotes por segundo vão para o navegador. Acima disso (um `ping -f`, por exemplo) o resto é só contado. */
const MAX_PER_SECOND = 40;

// Lista placa, MAC e IP de cada placa da máquina (menos a lo).
const IFACES = `for i in /sys/class/net/*; do n=\${i##*/}; [ "$n" = lo ] && continue; echo "$n $(cat $i/address) $(ip -4 -o addr show dev $n 2>/dev/null | awk '{print $4}' | cut -d/ -f1 | head -n1)"; done`;
// O `exec` faz o tcpdump herdar o PID do shell, então o arquivo guarda o PID do próprio tcpdump. Cada sessão
// mata só o dela: duas sessões seguidas (ligar e desligar rápido, ou o StrictMode do React) não se atrapalham.
const pidFile = (id: number) => `/tmp/.homelab-captura-${id}.pid`;
// O tcpdump pode ainda não ter gravado o PID quando a sessão fecha logo depois de abrir: espera até 1 s.
const killScript = (id: number) =>
  `for i in 1 2 3 4 5 6 7 8 9 10; do [ -s ${pidFile(id)} ] && break; sleep 0.1; done; ` +
  `kill $(cat ${pidFile(id)} 2>/dev/null) 2>/dev/null; rm -f ${pidFile(id)}`;
const tcpdump = (id: number) => `echo $$ > ${pidFile(id)}; exec tcpdump -l -n -e -tt -i any -Q in 2>/dev/null`;

type Send = (m: TrafficMessage) => void;

interface Session {
  id: number;
  subs: Set<Send>;
  stops: Array<() => void>;
  ready: Promise<void>;
  timer?: NodeJS.Timeout;
}

/**
 * Captura de verdade: roda o tcpdump dentro de cada máquina do lab e avisa quem está olhando a cada pacote
 * que uma máquina recebe. O MAC de origem diz de qual máquina o pacote veio, então dá para desenhar o salto
 * exato no fio, inclusive quando ele atravessa um roteador.
 */
export class TrafficHub {
  private sessions = new Map<string, Session>();
  private nextId = 1;

  constructor(
    private readonly runtime: Runtime,
    private readonly labs: LabManager,
  ) {}

  subscribe(labId: string, send: Send): () => void {
    let session = this.sessions.get(labId);
    if (!session) {
      const created: Session = { id: this.nextId++, subs: new Set(), stops: [], ready: Promise.resolve() };
      created.ready = this.start(labId, created).catch((err: Error) => {
        // Sessão que falhou não fica guardada: quem ligar de novo tenta outra vez e recebe o aviso.
        if (this.sessions.get(labId) === created) this.sessions.delete(labId);
        this.broadcast(created, { type: "aviso", text: err.message });
      });
      this.sessions.set(labId, created);
      session = created;
    }
    session.subs.add(send);
    const s = session;
    return () => {
      s.subs.delete(send);
      if (s.subs.size === 0) void this.stop(labId, s);
    };
  }

  private broadcast(s: Session, m: TrafficMessage): void {
    for (const send of s.subs) send(m);
  }

  private async start(labId: string, s: Session): Promise<void> {
    const targets = this.labs.captureTargets(labId);

    const missing = await Promise.all(
      targets.map(async (t) => (await this.runtime.exec(t.container, "command -v tcpdump", { timeoutMs: 5000 })).exitCode !== 0),
    );
    if (missing.some(Boolean)) {
      throw new Error("O tráfego ao vivo usa o tcpdump, que vem na imagem do projeto. Rode \"npm run image\" e suba o lab de novo.");
    }

    // MAC de cada placa → máquina e rede; e placa de cada máquina → rede.
    const byMac = new Map<string, { nodeId: string; network: string }>();
    const byIface = new Map<string, string>();
    for (const t of targets) {
      const r = await this.runtime.exec(t.container, IFACES, { timeoutMs: 5000 });
      for (const line of r.stdout.trim().split("\n").filter(Boolean)) {
        const [iface, mac, ip] = line.split(/\s+/);
        const network = ip ? t.ips[ip] : undefined;
        if (!iface || !mac || !network) continue;
        byMac.set(mac.toLowerCase(), { nodeId: t.nodeId, network });
        byIface.set(`${t.nodeId}/${iface}`, network);
      }
    }

    let budget = MAX_PER_SECOND;
    let dropped = 0;
    s.timer = setInterval(() => {
      budget = MAX_PER_SECOND;
      if (dropped > 0) {
        this.broadcast(s, { type: "descartados", count: dropped });
        dropped = 0;
      }
    }, 1000);

    for (const t of targets) {
      const stop = await this.runtime.execStream(t.container, tcpdump(s.id), (line) => {
        const p = parseTcpdumpLine(line);
        if (!p) return;
        const sender = byMac.get(p.srcMac);
        if (sender?.nodeId === t.nodeId) return;
        const network = byIface.get(`${t.nodeId}/${p.iface}`) ?? sender?.network;
        if (!network) return;
        if (budget <= 0) {
          dropped++;
          return;
        }
        budget--;
        const event: TrafficEvent = {
          t: p.t,
          from: sender?.nodeId ?? null,
          to: t.nodeId,
          network,
          proto: p.proto,
          label: p.label,
          text: p.text,
        };
        this.broadcast(s, { type: "pacote", event });
      });
      s.stops.push(stop);
    }
  }

  private async stop(labId: string, s: Session): Promise<void> {
    if (this.sessions.get(labId) === s) this.sessions.delete(labId);
    await s.ready;
    if (s.timer) clearInterval(s.timer);
    for (const stop of s.stops) stop();
    // Fechar o stream não mata o tcpdump dentro do container; o kill pelo PID mata.
    let targets: { container: string }[] = [];
    try {
      targets = this.labs.captureTargets(labId);
    } catch {
      return; // o lab já foi desligado, e o tcpdump foi junto
    }
    await Promise.all(targets.map((t) => this.runtime.exec(t.container, killScript(s.id), { timeoutMs: 5000 }).catch(() => undefined)));
  }
}
