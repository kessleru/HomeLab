/**
 * Testes com Docker de verdade. Rodam só com DOCKER_IT=1 (npm run test:docker).
 *
 * Para cada caso: sobe o lab, confirma que a verificação FALHA no começo,
 * tenta o "atalho" errado (que deve continuar falhando), aplica a solução certa
 * (que deve passar) e confere que nada ficou para trás no Docker.
 *
 * HOMELAB_IT_IMAGE escolhe a imagem. Com alpine:3.20 (padrão) só rodam os casos
 * que não precisam de iptables; com a imagem do projeto (npm run image) rodam todos.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import Docker from "dockerode";
import { loadCases, loadLessons } from "@homelab/shared/loader";
import { caseToLabSpec, lessonToLabSpec, practiceLabId, type LabSpec, type Lesson } from "@homelab/shared";
import { DockerRuntime } from "../src/docker/runtime.js";
import { LabManager } from "../src/labs.js";

const enabled = process.env.DOCKER_IT === "1";
const image = process.env.HOMELAB_IT_IMAGE ?? "alpine:3.20";
const casesDir = fileURLToPath(new URL("../../../cases", import.meta.url));
const lessonsDir = fileURLToPath(new URL("../../../lessons", import.meta.url));

interface Scenario {
  needsIptables?: boolean;
  /** Comandos que parecem resolver, mas não deveriam passar. */
  shortcut?: Array<{ node: string; run: string }>;
  /** Verificação que o atalho precisa deixar falhando (prova que o "erro comum" do caso é real). */
  shortcutFailsOn?: string;
  /** O atalho estraga o lab de vez (ex.: apagou o log): a solução é testada num lab novo. */
  shortcutBreaksLab?: boolean;
  solution: Array<{ node: string; run: string }>;
}

const scenarios: Record<string, Scenario> = {
  "padaria-firewall": {
    shortcutFailsOn: "painel-fechado",
    needsIptables: true,
    shortcut: [{ node: "web", run: "iptables -F INPUT" }],
    solution: [
      // Volta ao estado do caso e então remove só a regra da porta 80.
      { node: "web", run: "iptables -A INPUT -p tcp --dport 8080 -j DROP" },
      { node: "web", run: "iptables -D INPUT -p tcp --dport 80 -j DROP 2>/dev/null; true" },
    ],
  },
  "disco-cheio": {
    shortcutFailsOn: "log-preservado",
    shortcut: [{ node: "app", run: "pkill -f '[r]elatorio-debug'; rm -f /var/log/app/debug.log" }],
    shortcutBreaksLab: true,
    solution: [{ node: "app", run: "pkill -f '[r]elatorio-debug'; : > /var/log/app/debug.log" }],
  },
  "nome-errado": {
    shortcutFailsOn: "nome-abre",
    // Uma segunda linha no fim não ganha da linha velha, que vem antes.
    shortcut: [{ node: "caixa", run: "echo '10.30.1.20 padaria.local' >> /etc/hosts" }],
    // /etc/hosts é montado pelo Docker: "sed -i" não consegue trocar o arquivo, então reescrevemos o conteúdo.
    solution: [
      {
        node: "caixa",
        run: "sed 's/^10.30.1.99 padaria.local/10.30.1.20 padaria.local/' /etc/hosts > /tmp/hosts && cat /tmp/hosts > /etc/hosts",
      },
    ],
  },
  "config-dobrou": {
    shortcutFailsOn: "gerador-ativo",
    shortcut: [
      { node: "proxy", run: "pkill -f '[g]erador-features'; cp /etc/proxy/features.conf.ultima-boa /etc/proxy/features.conf" },
    ],
    // Passos separados de propósito: um "sh -c" que contém o caminho do gerador
    // casaria com o próprio pkill e mataria o shell da etapa.
    solution: [
      {
        node: "proxy",
        run: "sed -i 's#/var/lib/banco/\\*/features.txt#/var/lib/banco/default/features.txt#' /usr/local/bin/gerador-features",
      },
      { node: "proxy", run: "pkill -f '[g]erador-features'; true" },
      { node: "proxy", run: "cp /etc/proxy/features.conf.ultima-boa /etc/proxy/features.conf" },
      { node: "proxy", run: "(gerador-features > /dev/null 2>&1 &); sleep 3" },
    ],
  },
  "corrida-no-dns": {
    shortcutFailsOn: "sem-voltar-no-tempo",
    // Só restaura a zona: o aplicador lento continua com o defeito e escreve um plano velho de novo.
    shortcut: [
      {
        node: "dns",
        run: "n=$(ls /srv/planos | grep '\\.plano$' | sed 's/\\.plano$//' | sort -n | tail -n 1); cp /srv/planos/$n.plano /srv/zona/estoque.interno; echo $n > /srv/zona/.aplicado",
      },
    ],
    solution: [
      {
        node: "dns",
        run: `sed -i '/sleep "$atraso"/a\\    [ "$ultimo" -le "$(cat /srv/zona/.aplicado 2>/dev/null || echo 0)" ] \\&\\& { [ -n "$UMA_VEZ" ] \\&\\& exit 0; continue; }' /usr/local/bin/dns-enactor`,
      },
      { node: "dns", run: "pkill -f '[d]ns-enactor'; true" },
      {
        node: "dns",
        run: "n=$(ls /srv/planos | grep '\\.plano$' | sed 's/\\.plano$//' | sort -n | tail -n 1); cp /srv/planos/$n.plano /srv/zona/estoque.interno; echo $n > /srv/zona/.aplicado",
      },
      { node: "dns", run: "(dns-enactor rapido 0 > /dev/null 2>&1 &); (dns-enactor lento 11 > /dev/null 2>&1 &); sleep 2" },
    ],
  },
  "bucket-publico": {
    shortcutFailsOn: "site-aberto",
    // O atalho fecha o site também; a solução começa de um lab novo.
    shortcutBreaksLab: true,
    shortcut: [
      { node: "admin", run: "nuvem s3api put-bucket-policy --bucket rota-sul-contratos --policy privado" },
      { node: "admin", run: "nuvem s3api put-bucket-policy --bucket rota-sul-site --policy privado" },
    ],
    solution: [{ node: "admin", run: "nuvem s3api put-bucket-policy --bucket rota-sul-contratos --policy privado" }],
  },
  "balanceador-cego": {
    shortcutFailsOn: "aguenta-a-queda",
    shortcut: [{ node: "app-3", run: "(mini-web 80 /www > /dev/null 2>&1 &); sleep 1" }],
    solution: [{ node: "lb", run: "sed -i 's/CHECAGEM=nao/CHECAGEM=sim/' /etc/mini-lb.conf; sleep 3" }],
  },
  "permissao-negada": {
    shortcutFailsOn: "sem-escrita-para-todos",
    shortcut: [{ node: "app", run: "chmod 777 /srv/loja/uploads" }],
    solution: [{ node: "app", run: "chmod 755 /srv/loja/uploads && chown app:app /srv/loja/uploads" }],
  },
  "loja-do-zero": {
    shortcutFailsOn: "inicial",
    // Página inicial e serviço no ar, mas sem o nome no PC da loja.
    shortcut: [
      { node: "servidor", run: "mkdir -p /srv/brecho && echo '<h1>Brechó da Vó Lurdes</h1>' > /srv/brecho/index.html" },
      { node: "servidor", run: "mini-web 80 /srv/brecho > /dev/null 2>&1 &" },
      { node: "servidor", run: "echo '10.80.1.10 brecho.local' >> /etc/hosts" },
    ],
    solution: [
      {
        node: "servidor",
        run: [
          "echo ok > /srv/brecho/saude",
          "{ echo '<h1>Peças</h1><ul>'; while read -r p; do echo \"<li>$p</li>\"; done < /home/lurdes/pecas.txt; echo '</ul>'; } > /srv/brecho/pecas.html",
        ].join(" && "),
      },
      { node: "loja", run: "echo '10.80.1.10 brecho.local' >> /etc/hosts" },
    ],
  },
  "duas-redes": {
    shortcutFailsOn: "ping",
    shortcut: [{ node: "marta", run: "ip route add 10.90.2.0/24 via 10.90.1.1" }],
    solution: [{ node: "planilhas", run: "ip route add 10.90.1.0/24 via 10.90.2.1" }],
  },
  "backup-calado": {
    shortcutFailsOn: "destino-ruim-falha",
    shortcut: [{ node: "db", run: "sed -i 's/dump-v9/dump-v10/' /usr/local/bin/backup-diario && backup-diario" }],
    solution: [
      {
        node: "db",
        run: [
          "cat > /usr/local/bin/backup-diario <<'EOF'",
          "#!/bin/sh",
          "DESTINO=${BACKUP_DIR:-/backups}",
          'arquivo="$DESTINO/pedidos-$(date +%Y%m%d-%H%M%S).bkp"',
          'if ! dump-v10 > "$arquivo"; then',
          '  echo "$(date) ERRO backup falhou: $arquivo" >> /var/log/backup.log',
          '  rm -f "$arquivo"',
          "  exit 1",
          "fi",
          'echo "$(date) backup concluído: $arquivo" >> /var/log/backup.log',
          "EOF",
          "backup-diario",
        ].join("\n"),
      },
    ],
  },
  "servidor-esquecido": {
    shortcutFailsOn: "proximo-deploy",
    shortcut: [{ node: "web-3", run: "cp /www/versao.txt /tmp/x; echo 'versao=2 precos=tabela-2026' > /www/versao.txt" }],
    solution: [
      { node: "web-3", run: "echo 'ORIGEM=http://ops:8090' > /etc/agente.conf" },
      {
        node: "ops",
        run: [
          "cat > /usr/local/bin/confere-versoes <<'EOF'",
          "#!/bin/sh",
          'SERVIDORES=${SERVIDORES:-"web-1 web-2 web-3 web-4"}',
          "esperada=$(cat /srv/release/versao.txt)",
          "erro=0",
          "for s in $SERVIDORES; do",
          '  v=$(wget -qO- -T 2 "http://$s/versao.txt")',
          '  if [ "$v" != "$esperada" ]; then echo "DIFERENTE $s: $v"; erro=1; fi',
          "done",
          "exit $erro",
          "EOF",
          "sleep 4",
        ].join("\n"),
      },
    ],
  },
  "ssrf-metadados": {
    shortcutFailsOn: "metadados-com-token",
    // Desligar o serviço de metadados fecha o vazamento e quebra quem usa token.
    shortcut: [{ node: "metadados", run: "pkill -f '[m]etadados-handler'; true" }],
    shortcutBreaksLab: true,
    solution: [
      { node: "app", run: "echo cdn.loja.local >> /etc/preview/permitidos && sed -i 's/^CHECAR_DESTINO=nao/CHECAR_DESTINO=sim/' /etc/preview/app.conf" },
      { node: "metadados", run: "sed -i 's/^MODO=v1/MODO=v2/' /etc/metadados.conf" },
    ],
  },
};

/**
 * Prática das lições: para cada bloco try, o comando que a pessoa rodaria.
 * O teste confere que cada try falha no começo e passa depois desse comando.
 */
const lessonSolutions: Record<string, Record<string, Array<{ node: string; run: string }>>> = {
  "ip-e-rede": {
    "pedir-pagina": [{ node: "caixa", run: "wget -qO- http://10.10.1.20/" }],
    "ver-placas": [{ node: "servidor", run: "ip addr > /tmp/placas.txt" }],
    "local-no-servidor": [{ node: "servidor", run: "wget -qO- http://127.0.0.1/ > /tmp/eu.html" }],
    "local-no-caixa": [{ node: "caixa", run: "wget -qO- http://127.0.0.1/ 2> /tmp/erro.txt" }],
    "ver-sem-caminho": [{ node: "caixa", run: "ip route > /tmp/rotas.txt" }],
    "segundo-ip": [{ node: "caixa", run: "ip addr add 10.10.1.50/24 dev eth0" }],
  },
  "dividir-rede": {
    "rede-do-ip": [{ node: "admin", run: "echo 192.168.10.192 > /tmp/rede.txt" }],
    "plano-estoque": [{ node: "admin", run: "ip addr add 192.168.10.66/26 dev eth0" }],
  },
  "gateway-e-rotas": {
    "rota-ida": [{ node: "notebook", run: "ip route add 172.20.2.0/24 via 172.20.1.1" }],
    "rota-volta": [{ node: "impressora", run: "ip route add 172.20.1.0/24 via 172.20.2.1" }],
    "fila-abre": [{ node: "notebook", run: "wget -qO- http://172.20.2.20/" }],
  },
  "portas-e-servicos": {
    "listar-portas": [{ node: "servidor", run: "netstat -tln > /tmp/portas.txt" }],
    "novo-servico": [{ node: "servidor", run: "mini-web 9000 /novidades > /dev/null 2>&1 &" }],
  },
  "nomes-dns": {
    "nome-nao-existe": [{ node: "cliente", run: "getent hosts vitrine.local > /tmp/antes.txt; echo $? >> /tmp/antes.txt" }],
    "nome-no-hosts": [{ node: "cliente", run: "echo '10.30.1.20 vitrine.local' >> /etc/hosts" }],
    "abrir-pelo-nome": [{ node: "cliente", run: "wget -qO- http://vitrine.local/" }],
  },
  firewall: {
    "fechar-painel": [{ node: "servidor", run: "iptables -A INPUT -p tcp --dport 8080 -j DROP" }],
    "abrir-admin": [{ node: "servidor", run: "iptables -I INPUT -s 10.41.1.40 -p tcp --dport 8080 -j ACCEPT" }],
    "salvar-regras": [{ node: "servidor", run: "iptables-save > /etc/iptables.rules" }],
  },
  http: {
    "pedido-a-mao": [
      { node: "cliente", run: "printf 'GET / HTTP/1.0\\r\\nHost: doceria\\r\\n\\r\\n' | nc 10.42.1.10 80 > /tmp/resposta.txt" },
    ],
    "pagina-nova": [{ node: "web", run: "echo 'WhatsApp (34) 99999-0000' > /www/contato.html" }],
    "achar-404": [{ node: "cliente", run: "wget -qO- http://10.42.1.10/cardapio; true" }],
  },
  "terminal-e-arquivos": {
    "backup-conf": [{ node: "servidor", run: "cp /etc/loja/app.conf /etc/loja/app.conf.bak" }],
    "erros-do-banco": [{ node: "servidor", run: "grep 'ERRO banco' /var/log/loja/app.log > /tmp/erros-banco.txt" }],
    "pasta-release": [{ node: "servidor", run: "mkdir -p /srv/loja/releases/2026-12-13" }],
    "achar-log": [{ node: "servidor", run: "find / -name '*.log' 2>/dev/null > /tmp/logs.txt" }],
    "editar-limite": [{ node: "servidor", run: "sed -i 's/^limite_pedidos=200$/limite_pedidos=300/' /etc/loja/app.conf" }],
  },
  processos: {
    "achar-pid": [{ node: "servidor", run: "pgrep -f '[g]era-miniaturas' > /tmp/pid.txt" }],
    "parar-processo": [{ node: "servidor", run: "kill $(cat /tmp/pid.txt); sleep 1" }],
    "fila-em-segundo-plano": [{ node: "servidor", run: "fila-impressao > /dev/null 2>&1 &" }, { node: "servidor", run: "sleep 2" }],
  },
  disco: {
    "achar-culpado": [{ node: "servidor", run: "du -sh /dados/* > /tmp/tamanhos.txt" }],
    "limpar-cache": [{ node: "servidor", run: "rm /dados/cache/miniaturas-antigas.bin /dados/tmp/upload-123.part" }],
    "liberar-fantasma": [{ node: "servidor", run: ": > /proc/$(pgrep -f '[a]pp-fotos' | head -n 1)/fd/3" }],
  },
  "saida-e-erros": {
    "script-que-avisa": [
      {
        node: "servidor",
        run: [
          "cat > /usr/local/bin/copia-agenda <<'EOF'",
          "#!/bin/sh",
          'if ! cp /dados/agenda.txt "${DESTINO:-/copias}/agenda-$(date +%H%M%S).txt"; then',
          '  echo "ERRO: a cópia falhou"',
          "  exit 1",
          "fi",
          'echo "cópia feita"',
          "EOF",
        ].join("\n"),
      },
    ],
    "conferir-copia": [{ node: "servidor", run: "copia-agenda && ls -l /copias > /tmp/copias.txt" }],
  },
  "config-gerada": {
    "publicar-com-validacao": [
      {
        node: "servidor",
        run: [
          "cat > /usr/local/bin/publica-destaques <<'EOF'",
          "#!/bin/sh",
          'novo="$1"',
          'if [ -n "$(sort "$novo" | uniq -d)" ]; then',
          '  echo "ERRO: $novo tem linhas repetidas, mantendo a versão atual"',
          "  exit 1",
          "fi",
          'cp "$novo" /etc/vitrine/destaques.conf',
          "EOF",
          "chmod +x /usr/local/bin/publica-destaques",
        ].join("\n"),
      },
    ],
  },
  "nuvem-metadados": {
    "ler-credencial": [{ node: "app", run: "wget -qO- http://169.254.169.254/latest/meta-data/iam/security-credentials/loja-app-role > /tmp/credencial.json" }],
    "exigir-token": [{ node: "metadados", run: "sed -i 's/^MODO=v1/MODO=v2/' /etc/metadados.conf" }],
    "usar-token": [
      {
        node: "app",
        run: "TOKEN=$(wget -qO- --header 'X-aws-ec2-metadata-token-ttl-seconds: 60' http://169.254.169.254/latest/api/token) && wget -qO- --header \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/iam/security-credentials/loja-app-role > /tmp/com-token.json",
      },
    ],
  },
  "deploy-varias-maquinas": {
    conferidor: [
      {
        node: "ops",
        run: [
          "cat > /usr/local/bin/confere <<'EOF'",
          "#!/bin/sh",
          "v1=$(wget -qO- http://app-1/versao.txt)",
          "v2=$(wget -qO- http://app-2/versao.txt)",
          'echo "app-1 $v1 / app-2 $v2"',
          '[ "$v1" = "$v2" ]',
          "EOF",
          "chmod +x /usr/local/bin/confere",
        ].join("\n"),
      },
    ],
    "atualizar-app2": [{ node: "app-2", run: "echo 'versao=7' > /www/versao.txt" }],
  },
  "balanceamento-de-carga": {
    "derrubar-app2": [{ node: "app-2", run: "pkill -f '[m]ini-web'; true" }],
    "ligar-checagem": [{ node: "lb", run: "sed -i 's/CHECAGEM=nao/CHECAGEM=sim/' /etc/mini-lb.conf; sleep 3" }],
    "devolver-app2": [{ node: "app-2", run: "(mini-web 80 /www > /dev/null 2>&1 &); sleep 4" }],
  },
  "armazenamento-na-nuvem": {
    "enviar-objeto": [
      { node: "notebook", run: "echo 'catálogo de verão' > catalogo.txt && nuvem s3 cp catalogo.txt s3://fotos-loja/catalogo.txt" },
    ],
    "abrir-bucket": [{ node: "notebook", run: "nuvem s3api put-bucket-policy --bucket fotos-loja --policy publico-leitura" }],
    "fechar-e-conferir": [
      { node: "fora", run: "wget -qO- http://nuvem:4566/fotos-loja/catalogo.txt > /dev/null" },
      { node: "notebook", run: "nuvem s3api put-bucket-policy --bucket fotos-loja --policy privado" },
    ],
  },
  "condicao-de-corrida": {
    "perder-visitas": [
      {
        node: "servidor",
        run: "echo 0 > /tmp/visitas; (for i in $(seq 200); do soma-visita; done > /dev/null 2>&1) & (for i in $(seq 200); do soma-visita; done); wait; sleep 1",
      },
    ],
    "com-trava": [
      {
        node: "servidor",
        run: [
          "cat > /usr/local/bin/soma-visita <<'EOF'",
          "#!/bin/sh",
          "flock /tmp/visitas.trava sh -c 'n=$(cat /tmp/visitas 2>/dev/null || echo 0); sleep 0.01; echo $((n + 1)) > /tmp/visitas'",
          "EOF",
        ].join("\n"),
      },
      {
        node: "servidor",
        run: "echo 0 > /tmp/visitas; (for i in $(seq 200); do soma-visita; done > /dev/null 2>&1) & (for i in $(seq 200); do soma-visita; done); wait; sleep 1",
      },
    ],
  },
  "usuarios-permissoes": {
    "relatorios-do-app": [{ node: "servidor", run: "chown app:app /srv/relatorios" }],
    "proteger-segredo": [{ node: "servidor", run: "chmod 600 /etc/agencia/segredo.env" }],
    "pasta-da-equipe": [
      {
        node: "servidor",
        run: "addgroup equipe && addgroup maria equipe && addgroup joao equipe && chgrp equipe /srv/compartilhado && chmod 2770 /srv/compartilhado",
      },
    ],
  },
};

/** Lições cuja prática usa iptables: só rodam com a imagem do projeto. */
const LESSONS_WITH_IPTABLES = new Set(["firewall"]);

describe.runIf(enabled)("casos com Docker de verdade", () => {
  const runtime = new DockerRuntime();
  const docker = new Docker();
  let cases: Map<string, LabSpec>;
  let lessons: Lesson[] = [];
  let labs: LabManager;

  beforeAll(async () => {
    cases = new Map((await loadCases(casesDir)).map((c) => [c.id, caseToLabSpec(c)]));
    lessons = await loadLessons(lessonsDir);
    const specs = new Map(cases);
    for (const l of lessons) {
      const spec = lessonToLabSpec(l);
      if (spec) specs.set(spec.id, spec);
    }
    labs = new LabManager(runtime, specs, image);
    await labs.cleanupAll();
  });

  afterAll(async () => {
    await labs.cleanupAll();
  });

  it("cada caso do repositório tem um cenário de teste", () => {
    expect([...cases.keys()].sort()).toEqual(Object.keys(scenarios).sort());
  });

  for (const [caseId, sc] of Object.entries(scenarios)) {
    const skip = sc.needsIptables && image.startsWith("alpine");
    it.skipIf(skip)(
      `${caseId}: falha no início, o atalho não passa e a solução passa`,
      async () => {
        const lab = await labs.start(caseId);
        expect(lab.status).toBe("pronto");
        const run = async (steps: Array<{ node: string; run: string }>) => {
          for (const s of steps) await runtime.exec(labs.containerFor(lab.id, s.node), s.run, { timeoutMs: 30_000 });
        };

        const before = await labs.check(lab.id);
        expect(before.passed, "o caso já começa resolvido").toBe(false);

        if (sc.shortcut) {
          await run(sc.shortcut);
          const afterShortcut = await labs.check(lab.id);
          expect(afterShortcut.passed, "o atalho não deveria passar").toBe(false);
          if (sc.shortcutFailsOn) {
            const item = afterShortcut.items.find((i) => i.id === sc.shortcutFailsOn);
            expect(item?.passed, `depois do atalho, ${sc.shortcutFailsOn} deveria falhar`).toBe(false);
          }
          if (sc.shortcutBreaksLab) {
            await labs.destroy(lab.id);
            return void (await solveFresh(caseId, sc));
          }
        }

        await run(sc.solution);
        const after = await labs.check(lab.id);
        expect(after.items.filter((i) => !i.passed)).toEqual([]);
        expect(after.passed).toBe(true);
        await labs.destroy(lab.id);
        await expectNothingLeft();
      },
      120_000,
    );
  }

  it("o terminal interativo executa comandos e devolve a saída", async () => {
    const lab = await labs.start("nome-errado");
    const session = await runtime.openShell(labs.containerFor(lab.id, "web"));
    let output = "";
    session.stream.on("data", (d: Buffer) => (output += d.toString()));
    await session.resize(100, 30);
    session.stream.write("echo terminal-$((40+2))\n");
    await new Promise((r) => setTimeout(r, 1500));
    session.stream.end();
    expect(output).toContain("terminal-42");
    await labs.destroy(lab.id);
    await expectNothingLeft();
  }, 60_000);

  it("toda lição com prática tem solução para cada try", () => {
    for (const l of lessons) {
      const spec = lessonToLabSpec(l);
      if (!spec) continue;
      expect(Object.keys(lessonSolutions[l.id] ?? {}).sort(), l.id).toEqual(spec.checks.map((c) => c.id).sort());
    }
  });

  for (const [lessonId, tries] of Object.entries(lessonSolutions)) {
    it.skipIf(LESSONS_WITH_IPTABLES.has(lessonId) && image.startsWith("alpine"))(`lição ${lessonId}: cada prática falha antes e passa depois do comando`, async () => {
      const lab = await labs.start(practiceLabId(lessonId));
      expect(lab.status).toBe("pronto");
      for (const tryId of Object.keys(tries)) {
        const before = await labs.checkOne(lab.id, tryId);
        expect(before.passed, `${tryId} já começa resolvido`).toBe(false);
      }
      for (const [tryId, steps] of Object.entries(tries)) {
        for (const s of steps) await runtime.exec(labs.containerFor(lab.id, s.node), s.run, { timeoutMs: 30_000 });
        const after = await labs.checkOne(lab.id, tryId);
        expect(after, tryId).toMatchObject({ passed: true });
      }
      await labs.destroy(lab.id);
      await expectNothingLeft();
    }, 120_000);
  }

  async function solveFresh(caseId: string, sc: Scenario): Promise<void> {
    const lab = await labs.start(caseId);
    for (const s of sc.solution) await runtime.exec(labs.containerFor(lab.id, s.node), s.run, { timeoutMs: 30_000 });
    const after = await labs.check(lab.id);
    expect(after.items.filter((i) => !i.passed)).toEqual([]);
    await labs.destroy(lab.id);
    await expectNothingLeft();
  }

  async function expectNothingLeft(): Promise<void> {
    const containers = await docker.listContainers({ all: true, filters: { label: ["homelab-sim=1"] } });
    const networks = await docker.listNetworks({ filters: { label: ["homelab-sim=1"] } });
    expect(containers).toHaveLength(0);
    expect(networks).toHaveLength(0);
  }
});
