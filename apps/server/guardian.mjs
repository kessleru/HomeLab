// Guardião: roda separado do servidor (outro grupo de processos) e, quando o servidor some,
// apaga tudo que o Homelab Sim criou no Docker. Funciona mesmo se o servidor for morto à força
// (Ctrl+C no npm run dev, kill -9, terminal fechado).
import Docker from "dockerode";

const docker = new Docker();

async function cleanupOnce() {
  const filters = { label: ["homelab-sim=1"] };
  const containers = await docker.listContainers({ all: true, filters }).catch(() => []);
  await Promise.all(containers.map((c) => docker.getContainer(c.Id).remove({ force: true }).catch(() => undefined)));
  const networks = await docker.listNetworks({ filters }).catch(() => []);
  await Promise.all(networks.map((n) => docker.getNetwork(n.Id).remove().catch(() => undefined)));
  return containers.length + networks.length;
}

// O servidor pode ter morrido no meio da própria limpeza: um container "sendo removido" ainda segura a rede.
// Então repete até não sobrar nada (no máximo uns 10 segundos).
async function cleanup() {
  for (let i = 0; i < 20; i++) {
    if ((await cleanupOnce()) === 0) return;
    await new Promise((r) => setTimeout(r, 500));
  }
}

// O servidor segura a outra ponta do stdin. Quando ele morre, de qualquer jeito, o sistema fecha
// essa ponta e o stdin chega ao fim. (Conferir o PID não serve: dentro de container um processo
// morto pode virar zumbi e continuar "existindo".)
let done = false;
function finish() {
  if (done) return;
  done = true;
  cleanup().finally(() => process.exit(0));
}
process.stdin.on("end", finish);
process.stdin.on("error", finish);
process.stdin.on("close", finish);
process.stdin.resume();

// O concurrently (npm run dev) mata a árvore inteira de processos no Ctrl+C, guardião incluído.
// Ignorar esses sinais deixa ele terminar a limpeza; ele sai sozinho quando o stdin fecha.
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => undefined);
