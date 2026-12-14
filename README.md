<p align="center">
  <img src="docs/banner.svg" alt="HOMELAB escrito com pixels" width="760">
</p>

HomeLab é um laboratório de rede e Linux que roda no seu computador. Cada lição e cada caso sobe máquinas Linux
de verdade em containers Docker, ligadas por redes de verdade, e você mexe nelas por um terminal dentro do
navegador. Quando você resolve o problema, o app confere a solução nas próprias máquinas.

![Tela inicial do HomeLab](docs/img/inicio.png)

## O que tem dentro

**Lições.** São 18 lições curtas sobre IP e máscara, divisão de rede, gateway e rotas, portas, DNS, firewall,
HTTP, arquivos, usuários e permissões, processos, disco, códigos de erro, configuração gerada, deploy em várias
máquinas, metadados de nuvem, balanceador de carga, buckets na nuvem e condição de corrida. Cada página mistura texto, desenhos animados que mostram o pacote andando, terminais
de exemplo e exercícios que você faz numa máquina de treino ligada ao lado da lição.

**Casos.** São problemas de empresa para resolver pelo terminal, do iniciante ao avançado. Alguns são inspirados em
incidentes públicos, com link para o relatório original:

| Caso | Nível | Inspirado em |
| --- | --- | --- |
| O site da padaria saiu do ar | iniciante | |
| No space left on device | iniciante | |
| Pelo IP abre, pelo nome não | iniciante | |
| Permission denied no upload de fotos | iniciante | |
| Monte o site do brechó do zero | iniciante | |
| O arquivo de configuração que dobrou | intermediário | Cloudflare, nov/2025 |
| Ligue o escritório ao estoque por um roteador | intermediário | |
| O backup que dizia "concluído" todo dia | intermediário | GitLab, jan/2017 |
| Um servidor ficou na versão velha | intermediário | Knight Capital, ago/2012 |
| A pré-visualização que entregou a chave da nuvem | avançado | Capital One, 2019 |
| Os contratos estavam abertos na nuvem | intermediário | |
| Um em cada três pedidos dá erro | intermediário | |
| O nome do estoque ficou sem endereço | avançado | AWS, out/2025 |

Cada caso abre numa visão geral com o problema e as lições que ajudam nele, e daí você escolhe entre estudar ou ir
direto para o lab. No lab, cada máquina abre um terminal no próprio desenho da rede. O "Tráfego ao vivo" captura os
pacotes de verdade (com tcpdump dentro das máquinas) e mostra cada um correndo pelos fios, e o "Raio-X" de uma
máquina mostra os IPs, rotas, portas abertas, regras de firewall e processos dela, destacando o que mudou depois do
seu último comando. Depois que tudo passa, o app explica o que estava acontecendo e o que a empresa fez no caso real.

**Nuvem e arquitetura sem sair do computador.** As máquinas do lab trazem uma nuvem local parecida com o S3 (com
buckets, chaves e políticas, e um comando `nuvem` no formato do `aws s3`), um balanceador de carga com checagem de
saúde e um gerador de carga, tudo em shell, sem baixar nada além da imagem do lab.

## Instalar

Você precisa de um Linux com Docker, Node.js 20 ou mais novo e Git. Os comandos abaixo pedem a senha de
administrador por causa do `sudo`, que roda o comando como root.

### Docker

**Ubuntu, Debian, Linux Mint e derivados:**

```bash
sudo apt update
sudo apt install -y docker.io
```

O `apt update` atualiza a lista de pacotes, e o `apt install` instala o Docker (o `-y` responde "sim" às perguntas).

**Fedora:**

```bash
sudo dnf install moby-engine
sudo systemctl enable --now docker
```

O `moby-engine` é o Docker empacotado pelo próprio Fedora. O `systemctl enable --now docker` liga o serviço agora
(`--now`) e também em todo boot (`enable`), porque no Fedora ele vem desligado.

**Arch Linux e derivados:**

```bash
sudo pacman -S docker
sudo systemctl enable --now docker
```

O `pacman -S` instala o pacote, e o `systemctl` liga o serviço do mesmo jeito que no Fedora.

**Em qualquer distribuição**, coloque seu usuário no grupo `docker` para usar o Docker sem `sudo`:

```bash
sudo usermod -aG docker $USER
newgrp docker
docker run --rm hello-world
```

O `usermod -aG docker $USER` adiciona (`-a`) você ao grupo (`-G`) `docker`, sem tirar você dos outros grupos. O
`newgrp docker` aplica o grupo novo neste terminal (ou saia e entre de novo na sessão). O `docker run --rm
hello-world` roda um container de teste e apaga ele no fim (`--rm`); se aparecer a mensagem de boas-vindas, está
tudo certo. Quem está no grupo `docker` tem poder de root na máquina, então faça isso só no seu usuário.

### Node.js

Confira a versão com `node -v`. Se o comando não existir ou mostrar algo abaixo de 20, instale pelo
[nodejs.org](https://nodejs.org/) ou pelo [nvm](https://github.com/nvm-sh/nvm).

### HomeLab

```bash
git clone https://github.com/kessleru/HomeLab-Sim.git
cd HomeLab-Sim
npm install
npm run image
npm run dev
```

O `npm install` baixa as dependências do projeto. O `npm run image` monta uma vez a imagem Docker das máquinas do
lab, com as ferramentas de rede que as lições usam (precisa de internet). O `npm run dev` sobe o servidor e a
interface; abra <http://localhost:5173> no navegador.

Para sair, aperte Ctrl+C no terminal do `npm run dev`. O HomeLab apaga os containers e as redes que criou, mesmo se
o processo for derrubado à força.

## Como funciona

Cada rede do caso vira uma rede Docker e cada máquina vira um container Alpine Linux com permissão para mexer em
rotas e firewall (`NET_ADMIN`), mas sem modo privilegiado. Só um lab roda por vez. O servidor escuta apenas em
`127.0.0.1`, então nada do lab fica aberto para a sua rede. O navegador recebe a descrição do caso, mas nunca os
comandos que preparam o problema nem os que conferem a solução.

```
apps/web         Interface: React, React Flow (desenho da rede) e xterm.js (terminal)
apps/server      Fastify e dockerode: sobe os labs, abre os terminais e roda as verificações
packages/shared  Formato dos casos, lições e cenas (zod) e o leitor de YAML
cases/           Um caso por arquivo YAML
lessons/         Uma lição por arquivo YAML
images/node      Dockerfile das máquinas do lab
```

## Para quem quer contribuir

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor e interface com recarga automática |
| `npm run build` e `npm start` | Gera a versão final e roda tudo em <http://localhost:4300> |
| `npm run check` | Tipos, lint e testes rápidos |
| `npm run test:docker` | Sobe cada caso e cada lição de verdade e testa a solução certa e o atalho errado |

Para escrever um caso ou uma lição, leia antes o [guia de escrita](docs/guia-de-escrita.md) e o
[motor de cenas](docs/motor-de-cenas.md), que explica como montar os desenhos animados. Todo caso precisa de um
teste de integração em que a verificação falha no começo, o atalho errado também falha e a solução certa passa.
