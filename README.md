<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-escuro.svg">
    <img src="docs/banner.svg" alt="HOMELAB escrito com pixels" width="620">
  </picture>
</p>

<p align="center">
  <img src="docs/img/arte/banner.webp" alt="Personagens de massinha montando uma casinha de bolinhas: o servidor põe a última no telhado, o roteador traz outra e o banco de dados e o firewall encaixam a porta azul" width="720">
</p>

HomeLab é um laboratório de rede e Linux que roda no seu computador. Cada lição e cada caso sobe máquinas Linux
de verdade em containers Docker, ligadas por redes de verdade, e você mexe nelas por um terminal dentro do
navegador. Quando você resolve o problema, o app confere a solução nas próprias máquinas.

<p align="center">
  <img src="docs/img/inicio.webp" alt="Tela inicial do HomeLab: a palavra HOMELAB em pixels, os botões das lições, os personagens de mãos dadas ao lado de Casos e os cartões dos casos com as cenas de massinha" width="860">
</p>

<p align="center"><img src="docs/img/arte/blocos.webp" alt="" width="560"></p>

## O que tem dentro

<table align="center">
<tr>
<td align="center" width="110"><img src="docs/img/arte/area-redes.webp" alt="" width="56"><br><sub>Redes</sub></td>
<td align="center" width="110"><img src="docs/img/arte/area-linux.webp" alt="" width="56"><br><sub>Linux</sub></td>
<td align="center" width="110"><img src="docs/img/arte/area-web.webp" alt="" width="56"><br><sub>Web</sub></td>
<td align="center" width="110"><img src="docs/img/arte/area-nuvem.webp" alt="" width="56"><br><sub>Nuvem</sub></td>
<td align="center" width="110"><img src="docs/img/arte/area-deploy.webp" alt="" width="56"><br><sub>Deploy</sub></td>
<td align="center" width="110"><img src="docs/img/arte/area-arquitetura.webp" alt="" width="56"><br><sub>Arquitetura</sub></td>
</tr>
</table>

**Lições.** São 18 lições curtas sobre IP e máscara, divisão de rede, gateway e rotas, portas, DNS, firewall,
HTTP, arquivos, usuários e permissões, processos, disco, códigos de erro, configuração gerada, deploy em várias
máquinas, metadados de nuvem, balanceador de carga, buckets na nuvem e condição de corrida. Cada página mistura
texto, desenhos animados que mostram o pacote andando, terminais de exemplo e exercícios que você faz numa máquina
de treino ligada ao lado da lição.

**Casos.** São problemas de empresa para resolver pelo terminal, do iniciante ao avançado. Cada um tem uma cena de
massinha que mostra a dor do caso, e os inspirados em incidentes públicos trazem o link do relatório original.

<table>
<tr>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/padaria-firewall.webp" alt="" width="260"><br><b>O site da padaria saiu do ar</b><br><sub>Iniciante</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/disco-cheio.webp" alt="" width="260"><br><b>No space left on device</b><br><sub>Iniciante</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/nome-errado.webp" alt="" width="260"><br><b>Pelo IP abre, pelo nome não</b><br><sub>Iniciante</sub></td>
</tr>
<tr>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/permissao-negada.webp" alt="" width="260"><br><b>Permission denied no upload de fotos</b><br><sub>Iniciante</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/loja-do-zero.webp" alt="" width="260"><br><b>Monte o site do brechó do zero</b><br><sub>Iniciante</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/config-dobrou.webp" alt="" width="260"><br><b>O arquivo de configuração que dobrou de tamanho</b><br><sub>Intermediário · inspirado em Cloudflare, nov/2025</sub></td>
</tr>
<tr>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/duas-redes.webp" alt="" width="260"><br><b>Ligue o escritório ao estoque por um roteador</b><br><sub>Intermediário</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/backup-calado.webp" alt="" width="260"><br><b>O backup que dizia "concluído" todo dia</b><br><sub>Intermediário · inspirado em GitLab, jan/2017</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/servidor-esquecido.webp" alt="" width="260"><br><b>Um servidor ficou na versão velha</b><br><sub>Intermediário · inspirado em Knight Capital, ago/2012</sub></td>
</tr>
<tr>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/bucket-publico.webp" alt="" width="260"><br><b>Os contratos estavam abertos na nuvem</b><br><sub>Intermediário</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/balanceador-cego.webp" alt="" width="260"><br><b>Um em cada três pedidos dá erro</b><br><sub>Intermediário</sub></td>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/ssrf-metadados.webp" alt="" width="260"><br><b>A pré-visualização de links que entregou a chave da nuvem</b><br><sub>Avançado · inspirado em Capital One, 2019</sub></td>
</tr>
<tr>
<td align="center" width="33%" valign="top"><img src="apps/web/public/casos/corrida-no-dns.webp" alt="" width="260"><br><b>O nome do estoque ficou sem endereço</b><br><sub>Avançado · inspirado em AWS, out/2025</sub></td>
</tr>
</table>

**No lab**, cada máquina abre um terminal no próprio desenho da rede. O "Tráfego ao vivo" captura os pacotes de
verdade (com tcpdump dentro das máquinas) e mostra cada um correndo pelos fios, e o "Raio-X" de uma máquina mostra
os IPs, rotas, portas abertas, regras de firewall e processos dela, destacando o que mudou depois do seu último
comando. Depois que tudo passa, o app explica o que estava acontecendo e o que a empresa fez no caso real.

<p align="center">
  <img src="docs/img/lab.webp" alt="Lab do caso das duas redes: o desenho da rede com o terminal do PC da Marta rodando ping e, embaixo, o registro do tráfego ao vivo" width="860">
</p>

**Nuvem e arquitetura sem sair do computador.** As máquinas do lab trazem uma nuvem local parecida com o S3 (com
buckets, chaves e políticas, e um comando `nuvem` no formato do `aws s3`), um balanceador de carga com checagem de
saúde e um gerador de carga, tudo em shell, sem baixar nada além da imagem do lab.

<p align="center"><img src="docs/img/arte/blocos.webp" alt="" width="560"></p>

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

<p align="center"><img src="docs/img/arte/blocos.webp" alt="" width="560"></p>

## Como funciona

<p align="center">
  <img src="docs/img/arte/lab.webp" alt="Um notebook ligado por cabo a um roteador, que liga três contêineres de massinha, cada um no seu cabo, com pacotes azuis em cima dos cabos" width="640">
</p>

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

<p align="center">
  <img src="docs/img/arte/separador.webp" alt="Os personagens do HomeLab de mãos dadas: servidor, roteador, nuvem, terminal, banco de dados, firewall, globo e pasta" width="620">
</p>
