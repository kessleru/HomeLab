// Guardião: roda separado do servidor (outro grupo de processos) e, quando o servidor some,
// apaga tudo que o Homelab Sim criou no Docker. Funciona mesmo se o servidor for morto à força
// (Ctrl+C no npm run dev, kill -9, terminal fechado).
import Docker from "dockerode";

const docker = new Docker();

// Só apaga o que existia quando o servidor morreu. Assim, se um servidor novo subir logo em seguida
// (o tsx watch reinicia sozinho a cada arquivo salvo), os labs dele não são apagados por engano.
async function snapshot() {
  const filters = { label: ["homelab-sim=1"] };
  const containers = await docker.listContainers({ all: true, filters }).catch(() => []);
  const networks = await docker.listNetworks({ filters }).catch(() => []);
  return { containers: containers.map((c) => c.Id), networks: networks.map((n) => n.Id) };
}

async function removeAll(target) {
  const left = { containers: [], networks: [] };
  await Promise.all(
    target.containers.map((id) =>
      docker.getContainer(id).remove({ force: true }).catch((err) => {
        if (err?.statusCode !== 404) left.containers.push(id);
      }),
    ),
  );
  for (const id of target.networks) {
    await docker.getNetwork(id).remove().catch((err) => {
      if (err?.statusCode !== 404) left.networks.push(id);
    });
  }
  return left;
}

// Um container que estava sendo removido ainda segura a rede, então repete por até uns 10 segundos.
async function cleanup() {
  let target = await snapshot();
  for (let i = 0; i < 20 && target.containers.length + target.networks.length > 0; i++) {
    target = await removeAll(target);
    if (target.containers.length + target.networks.length > 0) await new Promise((r) => setTimeout(r, 500));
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
