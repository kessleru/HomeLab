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
  `/var/log/mini-web.log`) e os scripts de `apps/server/assets/*.sh` (nuvem local parecida com o S3: `mini-nuvem` e
  o cliente `nuvem`; balanceador `mini-lb` com `mini-lb-saude`; gerador `carga`). `traffic.ts` roda tcpdump em cada
  nó e manda os pacotes por WebSocket (`/api/labs/:id/traffic`); `inspect.ts` é o Raio-X (`/nodes/:id/inspect`).
  O `check` devolve `debrief` (explicação, erros comuns, porquê do fluxo) só quando
  tudo passa; `toPublic` nunca manda isso.
- `apps/web`: `components/Logo` (casa de pontos; o favicon `public/logo.svg` é a mesma casa em quadradinhos brancos sobre fundo escuro, sem a porta azul, para ler em 16 px em aba clara e escura), `components/AreaIcon` (ícones de massinha), `components/ClayLoading` (espera com os personagens passando o pacote; CSS `clay-*` em `styles.css`), `pages/CaseList`, `pages/CaseOverview` (primeira tela do caso), `pages/CaseView` (lições ou lab; canvas,
  modo mosaico, barra de ferramentas, Tráfego ao vivo, Raio-X), `lib/terminalBus` (botão Colar →
  terminal em foco),
  `components/Topology` (React Flow: máquinas, redes, janelas de terminal ligadas por fio, pacote animado),
  `components/XTerm` (xterm.js ↔ WebSocket), `components/CasePanel` (história, dicas, verificação,
  postmortem), `components/ui` (Segmented, Tag), `lib/useFlowPlayback` (animação do fluxo),
  `illustrations/` (desenhos SVG próprios por caso, campo `illustration` no YAML).
- `lessons/*.yaml`: lições (páginas de blocos: text, note, scene, terminal, table, widget, try). A prática
  (`practice`) sobe máquinas de verdade; cada `try` tem solução testada em `integration.test.ts`
  (`lessonSolutions`). Motor de cenas: `docs/motor-de-cenas.md` e exemplos em `docs/cenas/`.
- `challenges/*.yaml`: desafios de Linux (capture the flag). Schema em `packages/shared/src/challenge.ts`; o setup
  recebe `{{FLAG}}` trocado por uma flag nova a cada subida, e a conferência da flag ou da resposta roda no servidor
  (`LabManager.answer`). Segredo de processo passa por arquivo temporário, nunca pela linha de comando.
  Os desafios não aparecem soltos: `missionsFor` (em `mission.ts`) monta, pela data, três missões do dia (Iniciante com
  3 passos, Intermediário e Avançado com 4), juntando desafios do mesmo nível numa máquina só, sem dois que usem a mesma
  porta ou o `/etc/hosts`. Cada passo tem a própria flag (`{{FLAG:p1}}`). O servidor registra o lab da missão quando
  ela é aberta. `apps/server/test/challenges.docker.test.ts` resolve cada desafio e as missões de alguns dias.
  Os chips de comando de cada passo abrem a explicação do comando (`packages/shared/src/commands.ts`, uma entrada por
  comando; todo chip de desafio precisa achar a sua, há teste).
  Telas: `pages/Home` (início com um bloco por tipo de conteúdo; tipo novo é mais um item de `sections`),
  `pages/MissionView` (`#/desafio/1..3`) e `pages/CaseList` (`#/casos`).
- `cases/*.yaml`: um caso por arquivo. Cada caso tem cena de massinha (`photo.alt` no YAML, arquivo em
  `apps/web/public/casos/<id>.webp`); a receita do estilo está em `docs/arte-dos-casos.md`. Todo caso precisa de cenário em `apps/server/test/integration.test.ts`
  (com `shortcutFailsOn`) e de desenho em `illustrations/` (há teste para os dois).

## Regras do projeto

- TypeScript strict; nada de `any` sem motivo.
- Testes com `FakeRuntime` para lógica; Docker real só no teste de integração.
- Cada caso: verificação falha no começo, o "atalho" errado falha e a solução certa passa (testado).
- O navegador nunca recebe `setup` nem os comandos dos `checks` (`toPublic`).
- Visual: neutro, branco, arredondado; azul `#3B6EF5` só no que importa (tokens em `apps/web/src/styles.css`).
  A marca é a palavra HOMELAB em malha de pixels (`packages/shared/src/pixel.ts`), usada no hero e no banner
  do README (`node scripts/banner.mjs`).
- Interface sem texto de sobra: nada de subtítulo que explica o óbvio, contagem, tempo estimado ou rótulo que
  repete o que a história do caso já diz.
- Cenas: `packages/shared/test/cenas-layout.test.ts` reprova caixa que sai da cena, caixas encostadas e
  etiqueta de ligação que não cabe. Revise o texto das lições com `scripts/revisar-frases.py`.
- Mensagens de erro dizem o que fazer (o comando exato), sem pedir desculpas.

## Como escrever os textos

**Leia `docs/guia-de-escrita.md` antes de escrever qualquer texto para quem aprende** (lição, caso, dica,
erro). Ele tem a voz, a estrutura de página, a pesquisa por trás e a checklist. Resumo abaixo.

O texto não pode ter cara de IA. Fontes: guia "Signs of AI writing" da Wikipedia, guia de estilo da Dynatrace,
levantamento da Sounday com textos em pt-BR (nov/2026), Anti-Slop Writing Guide (louisfb01) e o guia de
"deslop" da Anaconda (out/2026). `packages/shared/test/estilo.test.ts` barra as muletas mais óbvias e frases
repetidas entre arquivos. O resto depende de revisão, e a revisão é obrigatória:

- **Explique de verdade.** Cada ideia aparece uma vez, na profundidade certa: o que é, um exemplo com números
  de verdade, e o que dá errado na prática. Não corte a explicação para ficar curto, corte a repetição.
- **Sem prévia e sem resumo.** Nada de "nesta lição você vai ver" nem de parágrafo final que repete o começo.
  Título da página diz o assunto; a primeira frase já é conteúdo.
- **Exemplo concreto sempre.** IP de verdade, nome de arquivo, saída de comando copiada de um lab real, hora,
  pessoa. Se a frase serviria para qualquer assunto, ela sai.
- **Conectivo com motivo.** Prefira "porque", "então", "mas" a "além disso". Não picote uma ideia em frases de
  três palavras para soar firme.
- **Nada de fórmula de contraste** ("não é X, é Y", "prova A. Não prova B." em sequência) nem de listas de três
  por hábito. Se são dois itens, escreva dois.
- **Nada de travessão.** Vírgula, ponto, dois-pontos ou parênteses.
- **Nada de frase pronta**: "é importante destacar", "vale ressaltar", "por fim", "o segredo está em",
  "faz toda a diferença", "crucial", "fundamental", "robusto", "mergulhar", "jornada".
- **Interface:** cada rótulo aparece uma vez por tela; não repita o título num subtítulo; botão diz o que faz.
- **Fatos de incidentes** só com fonte lida (link no caso). Nada inventado.
- Pode ter opinião ("isso é gambiarra", "não faça isso em produção") quando ajuda a decidir.

Campos de texto de um caso: `story` (a dor, com pessoa e hora), `objective`, `predict` (pergunta antes de mexer),
`toolbox` (cada comando com cada flag explicada em linguagem simples), `concept` (+ `more` e `links` para ir além),
`explanation` (passos do que estava por trás, só aparece depois de resolver), `mistakes` (tentativa comum e por
que não resolve), `postmortem`, `learn` (lições que a pessoa faz antes do lab). Casos `kind: construir` começam
vazios e pedem para montar algo do zero.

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
  `ip -br` só existem na imagem do projeto. O BusyBox do Alpine não tem servidor de DNS (`dnsd`): por isso a nuvem,
  o balanceador e o "DNS interno" do caso corrida-no-dns são scripts sobre `nc`.
- Captura de tráfego com Docker de verdade: `DOCKER_IT=1 HOMELAB_IT_CAPTURE_IMAGE=homelab-sim/node:1 npx vitest
  run apps/server/test/traffic.docker.test.ts`.
- Desenho do caso: rede sem `position` vai para baixo das máquinas, no meio delas. Quando a rede fica acima de
  uma máquina, o cabo sai por cima do cartão (`net-up`). `apps/web/src/lib/topology.test.ts` reprova cartão
  encostado e cabo que atravessa outra máquina em todos os casos.
- Terminal: fechar a janela manda SIGHUP para o shell e para o que roda na frente (`ShellSession.hangup`), como
  um SSH que cai; o que a pessoa deixou em segundo plano com `( ... &)` continua. A captura de tráfego mata só o
  próprio tcpdump (PID em `/tmp/.homelab-captura-N.pid`), nunca com `pkill`, porque o StrictMode do React abre e
  fecha a sessão duas vezes em dev.
- Check que precisa simular uma falha: os checks rodam em ordem, então um check pode derrubar algo e o seguinte
  conferir (veja balanceador-cego). Se o atalho deixa o lab num estado que a solução não desfaz, use
  `shortcutBreaksLab: true` no cenário.

## Próximos passos

Feitos: captura de pacote real nos fios, nuvem local (mini-nuvem), primeiros casos de arquitetura (balanceador,
corrida no DNS). Próximos: mais casos do catálogo de 30 (área × nível), mais serviços na nuvem local (fila,
banco chave-valor) e casos de arquitetura com cache e filas. O modo plantão ficou de fora por decisão do Otávio.

Ideia guardada para depois: montador de blocos (a pessoa liga as peças e escolhe IPs com o mouse). Só vale para
casos de construir que peçam isso; a base já permite (`LabSpec`, `refineTopology`). Não faça antes de um caso
precisar.
