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
  `mini-web` em todo nó: servidor HTTP com `nc` do BusyBox).
- `apps/web`: `pages/CaseList`, `pages/CaseView` (canvas, modo mosaico, barra de ferramentas),
  `components/Topology` (React Flow: máquinas, redes, janelas de terminal ligadas por fio, pacote animado),
  `components/XTerm` (xterm.js ↔ WebSocket), `components/CasePanel` (história, dicas, verificação,
  postmortem), `components/ui` (Segmented, Tag), `lib/useFlowPlayback` (animação do fluxo),
  `illustrations/` (desenhos SVG próprios por caso, campo `illustration` no YAML).
- `cases/*.yaml`: um caso por arquivo. Todo caso precisa de cenário em `apps/server/test/integration.test.ts`.

## Regras do projeto

- TypeScript strict; nada de `any` sem motivo.
- Testes com `FakeRuntime` para lógica; Docker real só no teste de integração.
- Cada caso: verificação falha no começo, o "atalho" errado falha e a solução certa passa (testado).
- O navegador nunca recebe `setup` nem os comandos dos `checks` (`toPublic`).
- Visual: neutro, branco, arredondado; azul `#3B6EF5` só no que importa (tokens em `apps/web/src/styles.css`).
- Mensagens de erro dizem o que fazer (o comando exato), sem pedir desculpas.

## Armadilhas já encontradas

- `pgrep -f`/`pkill -f` casam com o próprio `sh -c` que contém o padrão: use `'[n]ome'`, e não junte
  `pkill` com outro comando que cite o mesmo nome no mesmo `sh -c`.
- `/etc/hosts` é bind mount do Docker: `sed -i` não funciona nele.
- YAML: ` #` em valor sem aspas é comentário.
- Docker 28+ descarta tráfego roteado entre redes por um container; por isso as redes usam
  `com.docker.network.bridge.gateway_mode_ipv4=nat-unprotected` (com fallback para Docker antigo).
- tmpfs no Docker precisa de `size=16m`, não `16m` (o planner converte).
- `exec` com processo em segundo plano: redirecione a saída (`> /dev/null 2>&1 &`) ou o exec não termina.

## Próximos passos

Seguir as fases do quadro: pacotes animados (captura + animação nos fios), mais casos (catálogo de 30 casos
reais por área × nível, com o modo plantão), nuvem local (AWS Emulator/LocalEmu) e arquitetura.
