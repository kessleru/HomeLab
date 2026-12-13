# Homelab Sim

Uma homelab simulada para aprender redes, Linux, nuvem e arquitetura **consertando incidentes de verdade**.

Cada caso sobe uma rede real na sua máquina: as máquinas são containers Linux, os cabos são redes Docker e o
roteador encaminha pacotes de verdade. Você investiga pelo terminal dentro do navegador, como num plantão, e o
app confere a solução item por item.

## O que já funciona (MVP)

- Lista de casos com filtro por área e nível
- Canvas com a topologia do caso (máquinas, interfaces, IPs e redes)
- Botão **Subir lab**: cria redes e containers, prepara cada máquina e "quebra" o que o caso pede
- Terminal real de cada máquina: clique nela e o terminal abre **no próprio canvas**, ligado à máquina por um
  fio (estilo Maestri). Dá para abrir todos de uma vez, arrastar as janelas ou trocar para o modo **Mosaico**
- **Ver o fluxo**: um pacote anima pelos cabos e mostra até onde o pedido chega. Antes de resolver, só mostra
  onde para; depois de resolver, mostra o porquê e o caminho consertado
- Ilustrações próprias para cada caso, no mesmo traço da interface
- Modos **Guiado** (conceito aberto, dicas grátis) e **Desafio** (dicas custam pontos)
- Dicas em três camadas: como pensar → onde olhar → o comando
- **Verificar solução** item por item, com mensagens que não entregam a resposta e travas contra "atalhos"
  (ex.: desligar o firewall inteiro não vale)
- Postmortem no fim, com o que a empresa fez no caso real e o link da fonte
- 4 casos: firewall da padaria, disco cheio, nome que não resolve e o arquivo de config que dobrou
  (inspirado na queda da Cloudflare de 18/11/2025)

## Requisitos

- Linux (feito no Linux Mint), Docker e Node.js 20 ou mais novo

### Instalar o Docker no Linux Mint

```bash
sudo apt update
sudo apt install -y docker.io
sudo usermod -aG docker $USER
newgrp docker
```

O que cada comando faz:

- `sudo apt update`: atualiza a lista de pacotes disponíveis. `sudo` roda como administrador.
- `sudo apt install -y docker.io`: instala o Docker. `-y` responde "sim" automaticamente às perguntas.
- `sudo usermod -aG docker $USER`: coloca seu usuário no grupo `docker`, para usar o Docker sem `sudo`.
  `-a` (append) **adiciona** ao grupo sem tirar você dos outros; `-G docker` diz qual grupo; `$USER` é o seu usuário.
- `newgrp docker`: aplica o grupo novo no terminal atual (ou saia e entre de novo na sessão).

Teste com `docker run --rm hello-world`. Se aparecer a mensagem de boas-vindas, está pronto.

## Rodando

```bash
npm install        # instala as dependências do projeto
npm run image      # cria a imagem das máquinas do lab (uma vez só, precisa de internet)
npm run dev        # sobe o servidor (porta 4300) e a interface (porta 5173)
```

Abra <http://localhost:5173>. Para usar a versão "de produção", rode `npm run build` e depois `npm start`
(tudo em <http://localhost:4300>).

`npm run image` roda `docker build -t homelab-sim/node:1 images/node`: `build` monta uma imagem a partir do
`Dockerfile` da pasta `images/node`, e `-t` dá o nome `homelab-sim/node` com a versão `1`.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor e interface com recarga automática |
| `npm run build` / `npm start` | Gera a versão final e roda tudo numa porta só |
| `npm run image` | Cria a imagem Docker das máquinas do lab |
| `npm run check` | Tipos + lint + testes (o que o CI roda) |
| `npm test` | Testes rápidos, sem Docker |
| `npm run test:docker` | Sobe cada caso de verdade e testa atalho errado e solução certa |

`npm run test:docker` usa por padrão `alpine:3.20` e pula o caso que precisa de `iptables`. Para rodar todos:
`HOMELAB_IT_IMAGE=homelab-sim/node:1 npm run test:docker`.

## Como funciona

```
apps/web     React + React Flow (canvas) + xterm.js (terminal) + Tailwind
apps/server  Fastify + dockerode: sobe labs, abre terminais via WebSocket, roda as verificações
packages/shared  Schema dos casos (zod), tipos da API e o leitor de YAML
cases/       Um arquivo YAML por caso
images/node  Dockerfile das máquinas do lab
```

- Cada **rede** do caso vira uma rede Docker; cada **máquina**, um container com `NET_ADMIN`
  (para mexer em rotas e firewall) e limites de memória e processos.
- O servidor só escuta em `127.0.0.1`: nada do lab fica exposto na sua rede.
- Um lab por vez (as sub-redes dos casos se repetem). Subir outro caso derruba o anterior.
- Ao fechar o servidor (Ctrl+C) ou ao abrir de novo, tudo que tiver o rótulo `homelab-sim` é removido.
- O navegador nunca recebe os comandos de setup nem de verificação, só as descrições.

## Escrevendo um caso

Crie `cases/NN-nome.yaml`. O schema completo está em `packages/shared/src/schema.ts`; o mais simples para
copiar é `cases/03-nome-errado.yaml`. Campos principais:

- `story` (a dor), `objective`, `concept` (cartão de 5 linhas para o modo guiado)
- `networks` e `nodes` (IPs dentro da sub-rede; o último IP utilizável, ex. `.254`, é do Docker)
- `setup`: comandos que preparam e "quebram" o lab; `detach: true` para processos que ficam rodando
- `hints`: exatamente três camadas, `metodo`, `onde`, `comando`
- `checks`: cada item roda um comando numa máquina; passa se o código de saída e o texto esperado baterem.
  Use `failHint` para orientar sem entregar a resposta.
- `inspiredBy` com a fonte, quando o caso vem de um incidente real

Depois, acrescente o cenário de atalho e de solução em `apps/server/test/integration.test.ts`: o teste
falha se existir caso sem cenário.

### Armadilhas conhecidas

- `pgrep -f nome` dentro de um check casa com o próprio `sh -c` do check. Use `pgrep -f '[n]ome'`.
- `/etc/hosts` é montado pelo Docker: `sed -i` falha nele. Edite com `vi` ou reescreva com `cat > /etc/hosts`.
- Em YAML, ` #` no meio de um valor sem aspas vira comentário. Ponha aspas em comandos com `#`.

## Segurança

- As redes do lab usam `gateway_mode_ipv4=nat-unprotected` para o roteador do caso conseguir encaminhar
  pacotes entre redes (o Docker 28+ bloqueia isso por padrão). O servidor escuta só em `127.0.0.1`.
- Os containers têm `NET_ADMIN` e `NET_RAW`, mas não são privilegiados.

## Próximos passos (do quadro do projeto)

1. MVP (este) → 2. pacotes animados nos fios e modo "explica o que aconteceu" → 3. biblioteca de casos com
   níveis e modo plantão → 4. nuvem local (AWS Emulator / LocalEmu) → 5. arquitetura (carga e falhas)
