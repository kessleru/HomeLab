# Homelab Sim: notas para o Claude Code

App para aprender infraestrutura com casos reais. Labs são containers Docker de verdade; a interface é
React. Toda a interface e os textos dos casos são em português do Brasil.

## Comandos

- `npm run check`: typecheck + lint + testes rápidos. Rode antes de dar algo por pronto.
- `npm run test:docker`: integração com Docker real (alpine:3.20). Com `HOMELAB_IT_IMAGE=homelab-sim/node:1`
  roda também o caso que precisa de iptables (depois de `npm run image`).
- `npm run dev`: servidor em :4300 e Vite em :5173 (proxy de /api, inclusive WebSocket).

## Estrutura

- `packages/shared`: schema zod dos casos (`schema.ts`), tipos da API (`api.ts`), leitor de YAML
  (`loader.ts`, só Node; importe por `@homelab/shared/loader`). O pacote precisa ser compilado antes dos
  outros (`npm run build -w @homelab/shared`); os scripts da raiz já fazem isso.
- `apps/server`: `docker/planner.ts` (caso → plano, função pura), `docker/runtime.ts` (interface `Runtime`
  e implementação com dockerode), `labs.ts` (sobe/verifica/derruba, um lab por vez, operações em fila),
  `terminal.ts` (WebSocket ↔ `docker exec` com TTY), `app.ts` (rotas Fastify), `prelude.ts` (instala
  `mini-web` em todo nó: servidor HTTP com `nc` do BusyBox que entrega arquivos, dá 404 e grava
  `/var/log/mini-web.log`). O `check` devolve `debrief` (explicação, erros comuns, porquê do fluxo) só quando
  tudo passa; `toPublic` nunca manda isso.
- `apps/web`: `pages/CaseList`, `pages/CaseView` (canvas, modo mosaico, barra de ferramentas),
  `components/Topology` (React Flow: máquinas, redes, janelas de terminal ligadas por fio, pacote animado),
  `components/XTerm` (xterm.js ↔ WebSocket), `components/CasePanel` (história, dicas, verificação,
  postmortem), `components/ui` (Segmented, Tag), `lib/useFlowPlayback` (animação do fluxo),
  `illustrations/` (desenhos SVG próprios por caso, campo `illustration` no YAML).
- `cases/*.yaml`: um caso por arquivo. Todo caso precisa de cenário em `apps/server/test/integration.test.ts`
  (com `shortcutFailsOn`) e de desenho em `illustrations/` (há teste para os dois).

## Regras do projeto

- TypeScript strict; nada de `any` sem motivo.
- Testes com `FakeRuntime` para lógica; Docker real só no teste de integração.
- Cada caso: verificação falha no começo, o "atalho" errado falha e a solução certa passa (testado).
- O navegador nunca recebe `setup` nem os comandos dos `checks` (`toPublic`).
- Visual: neutro, branco, arredondado; azul `#3B6EF5` só no que importa (tokens em `apps/web/src/styles.css`).
- Mensagens de erro dizem o que fazer (o comando exato), sem pedir desculpas.

## Como escrever os textos

O texto não pode ter cara de IA. Fontes: guia "Signs of AI writing" da Wikipedia, guia de estilo da Dynatrace,
levantamento da Sounday com textos em pt-BR (nov/2026). `packages/shared/test/estilo.test.ts` barra as
muletas mais óbvias. O resto depende de revisão:

- Escreva como um colega de plantão mandando mensagem: "você", presente, verbo concreto. Misture frase curta
  com frase longa; parágrafos de tamanhos diferentes.
- Detalhe que só quem viveu sabe: a hora, o nome do arquivo, o número que aparece na tela, o comando exato.
  Nada de "diversos fatores" ou "vários aspectos".
- Nada de travessão. Use vírgula, ponto, dois-pontos ou parênteses.
- Nada de frase pronta: "é importante destacar", "vale ressaltar", "por fim", "o segredo está em",
  "faz toda a diferença", "não é só X, é Y", "crucial", "fundamental", "robusto", "mergulhar", "jornada".
- Não agrupe de três em três por hábito. Se são dois itens, escreva dois.
- Não feche parágrafo com resumo ou frase de efeito. Acabou a informação, acabou o parágrafo.
- Pode ter opinião ("isso é gambiarra", "não faça isso em produção") quando ela ajuda a decidir.

Campos de texto de um caso: `story` (a dor, com pessoa e hora), `objective`, `predict` (pergunta antes de mexer),
`toolbox` (cada comando com cada flag explicada em linguagem simples), `concept` (+ `more` e `links` para ir além),
`explanation` (passos do que estava por trás, só aparece depois de resolver), `mistakes` (tentativa comum e por
que não resolve), `postmortem`. Casos `kind: construir` começam vazios e pedem para montar algo do zero.

## Armadilhas já encontradas

- `pgrep -f`/`pkill -f` casam com o próprio `sh -c` que contém o padrão: use `'[n]ome'`, e não junte
  `pkill` com outro comando que cite o mesmo nome no mesmo `sh -c`.
- `/etc/hosts` é bind mount do Docker: `sed -i` não funciona nele.
- YAML: ` #` em valor sem aspas é comentário.
- Docker 28+ descarta tráfego roteado entre redes por um container; por isso as redes usam
  `com.docker.network.bridge.gateway_mode_ipv4=nat-unprotected` (com fallback para Docker antigo).
- tmpfs no Docker precisa de `size=16m`, não `16m` (o planner converte).
- `exec` com processo em segundo plano: redirecione a saída (`> /dev/null 2>&1 &`) ou o exec não termina.
- YAML: valor com `: ` (ex.: cabeçalho HTTP) precisa de aspas.
- Nomes entre máquinas: cada container entra na rede com alias igual ao id do nó (`wget http://web-3/`).
- Sem acesso a CDN do apk no sandbox: teste com `alpine:3.20` puro (BusyBox). `iptables`, `ss`, `tcpdump` e
  `ip -br` só existem na imagem do projeto.

## Próximos passos

Seguir as fases do quadro: captura de pacote real para animar os fios, mais casos (catálogo de 30 casos
reais por área × nível; já planejado: corrida no DNS inspirada na AWS de out/2025), modo plantão, nuvem local
(AWS Emulator/LocalEmu) e arquitetura.
