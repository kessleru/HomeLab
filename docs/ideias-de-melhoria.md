# O que dá para melhorar no Homelab Sim

Lista crítica, escrita em dezembro de 2026 depois de usar o app de ponta a ponta. Cada ideia tem o que é, por
que ajuda quem aprende, como fazer com o que já existe no código, a dificuldade e um veredito honesto.

**Dificuldade:** fácil cabe numa sessão de trabalho; média leva de 2 a 3; difícil mexe na arquitetura ou leva
4 sessões ou mais.

**Veredito:** "faça" quando o ganho é claro e o risco é baixo; "talvez" quando depende de outra coisa ou o
ganho é menor que o custo agora; "não faça" quando parece boa mas atrapalha.

## A régua que usei

Uma ideia só entrou como "faça" se passa nas três perguntas:

1. **Ensina mais?** O app existe para a pessoa entender infraestrutura mexendo. Animação que só enfeita perde
   para animação que mostra uma coisa que o terminal esconde (o pacote morrendo no firewall, a porta que fechou).
2. **É real?** O diferencial do app é que as máquinas são de verdade. Tudo que aparece na tela precisa vir do
   lab (tcpdump, iptables, netstat, docker), nunca de um roteiro fingindo que aconteceu.
3. **Cabe no visual?** Branco, neutro, arredondado, azul só no que importa, sem texto de sobra. Uma ideia que
   pede outro estilo (3D, neon, gamificação com placar) quebra a identidade que já está boa.

## Resumo

| # | Ideia | Dificuldade | Impacto | Veredito |
|---|-------|-------------|---------|----------|
| 1 | Modo livre com caos: cortar cabo, derrubar máquina, atrasar a rede | média | alto | faça primeiro |
| 2 | Portas vivas nos cartões das máquinas | média | alto | faça |
| 3 | Regra do firewall que pegou o pacote acende | média | alto | faça |
| 4 | Abrir um pacote e ver as camadas | média | alto | faça |
| 5 | Gerador de caso e os próximos casos do catálogo | fácil + conteúdo | alto | faça sempre |
| 6 | "Ver o fluxo" com a câmera seguindo o pacote | média | médio | faça |
| 7 | Caderno de comandos da pessoa | fácil | médio | faça |
| 8 | Mentor por regras, que comenta o comando perigoso | média | alto | faça depois do 7 |
| 9 | Mapa de casos por área e nível | fácil | médio | faça |
| 10 | Linha do tempo do incidente real | média (conteúdo) | médio | faça nos 5 casos reais |
| 11 | Gráfico vivo de pedidos no balanceador | média | médio | faça junto com casos de arquitetura |
| 12 | Fila e banco chave-valor na nuvem local | média cada | alto | faça antes dos casos de fila e cache |
| 13 | Exportar o postmortem em Markdown | fácil | médio | faça |
| 14 | Desenhos dos casos com movimento leve | fácil | baixo | talvez |
| 15 | Tema escuro | média | médio | talvez, depois |
| 16 | Testes de ponta a ponta guardados no repositório | média | alto (para você) | faça |
| 17 | Rodar o app inteiro com um `docker run` | média | alto para divulgar | talvez, quando for divulgar |
| 18 | Editor visual de casos | difícil | baixo agora | não faça ainda |
| 19 | Tutor com IA online | difícil | incerto | não faça |
| 20 | Visual 3D ou isométrico | difícil | negativo | não faça |
| 21 | Pontos, ranking e sequência de dias | média | negativo | não faça |
| 22 | Narração das lições com voz de IA | média | baixo | não faça |

---

## 1. Modo livre com caos

**O que é.** Qualquer lab abre sem objetivo, e a pessoa ganha ações de caos no próprio desenho: clicar num cabo
e cortar, clicar numa máquina e desligar, colocar 300 ms de atraso ou 20% de perda num cabo. Depois religa tudo
com um clique.

**Por que ajuda.** É o pedido original do projeto ("é um home lab, um playground"). Hoje o lab é sempre um caso
com começo, meio e fim. Com o caos a pessoa testa hipóteses sozinha: "se o app-2 cair, o balanceador aguenta?",
"o ping ainda chega com 20% de perda?". E tudo continua real.

**Como fazer.**
- Cortar cabo: `docker network disconnect <rede> <container>` e, para religar, `docker network connect --ip <ip>
  --alias <id>` com o mesmo IP do plano. O dockerode já tem as duas chamadas.
- Desligar máquina: `docker pause` e `docker unpause`. É melhor que `stop`, porque não perde processos nem
  arquivos e volta na hora.
- Atraso e perda: `tc qdisc add dev eth0 root netem delay 300ms loss 20%` dentro do container. Os containers já
  têm `NET_ADMIN`, e o `tc` vem no iproute2 da imagem do projeto.
- Desenho: cabo cortado fica tracejado e cinza, máquina pausada fica esmaecida, cabo com atraso ganha uma
  etiqueta pequena "300 ms". Com o tráfego ao vivo ligado, as bolinhas passam a andar no ritmo do atraso de
  verdade, e isso é o que mais impressiona na demonstração.

**Riscos.** O `netem` depende do módulo `sch_netem` do kernel. No Linux Mint ele existe, mas convém conferir com
`modprobe sch_netem` e mostrar a mensagem de erro com o comando exato se faltar. Religar um cabo precisa devolver
o mesmo IP e o mesmo alias, senão os nomes entre máquinas quebram; isso pede um teste de integração.

**Dificuldade:** média. **Veredito:** faça primeiro. Abre espaço para casos novos ("a rede do estoque perde
pacote à tarde") sem escrever um cenário para cada um.

## 2. Portas vivas nos cartões das máquinas

**O que é.** Cada cartão mostra os serviços escutando como pequenas "tomadas": `:80 mini-web`, `:4566 nuvem`.
Quando o processo morre, a tomada apaga; quando a pessoa sobe um serviço, ela aparece com um brilho azul curto.

**Por que ajuda.** Metade dos casos gira em torno de "tem alguém escutando nessa porta?". Hoje a pessoa precisa
abrir o Raio-X de cada máquina para saber. Com a tomada no cartão, o app-3 sem o `:80` do balanceador-cego
aparece de cara, e o efeito de `pkill` ou de subir o `mini-web` fica visível na hora.

**Como fazer.** O Raio-X já roda `netstat -ltnu` e já sabe filtrar o ruído. Um endpoint novo devolve só as
portas de todas as máquinas numa chamada, e a tela consulta a cada 3 s enquanto a aba está visível. O cartão
mostra no máximo 3 portas e "+2" quando houver mais.

**Riscos.** Num lab de 6 máquinas isso é 6 execs a cada 3 s, o que o Docker aguenta bem. Também é preciso
garantir que a tomada não entregue a resposta de um caso "de descobrir a porta"; nesses, dá para esconder no
modo Desafio.

**Dificuldade:** média. **Veredito:** faça.

## 3. A regra do firewall que pegou o pacote acende

**O que é.** No Raio-X (ou num painel do roteador), as regras do iptables aparecem com contadores, e a regra que
acabou de casar com um pacote pisca. Se o ping morreu num `DROP`, a pessoa vê exatamente qual linha matou.

**Por que ajuda.** Firewall é o assunto em que mais gente fica no escuro, porque o `DROP` não avisa nada: o
pacote some. Ver o contador da linha 3 subir a cada ping transforma "não funciona" em "esta regra está pegando".
Serve para padaria-firewall, duas-redes e para os próximos casos de NAT.

**Como fazer.** Trocar `iptables -S` por `iptables -L -n -v -x --line-numbers` no script do Raio-X e comparar os
contadores entre duas leituras. Opcional e mais ousado: quando o tráfego ao vivo vê um pacote chegar e o
contador de uma regra `DROP` sobe no mesmo segundo, a bolinha para na máquina com um "x" vermelho em vez de
seguir.

**Riscos.** A ligação pacote ↔ regra pelo segundo é uma aproximação; com muito tráfego ela erra. Por isso a
primeira versão só acende a regra, e a bolinha que morre fica para depois de testar com casos reais.

**Dificuldade:** média (só os contadores: fácil). **Veredito:** faça.

## 4. Abrir um pacote e ver as camadas

**O que é.** Clicar numa linha do registro de tráfego (ou numa bolinha) abre um cartão com as camadas do pacote
empilhadas: Ethernet (MAC de origem e destino), IP (origem, destino, TTL), TCP ou UDP (portas, flags) e o que vai
dentro ("GET /pedidos"). Quando o pacote atravessa o roteador, dá para comparar os dois lados e ver o MAC mudar
enquanto o IP continua igual.

**Por que ajuda.** "O MAC muda a cada salto e o IP não" é das ideias mais difíceis de enxergar só lendo. Aqui
ela aparece num pacote que a própria pessoa mandou. É também a ponte para o Wireshark, que ela vai usar no
trabalho.

**Como fazer.** O tcpdump já roda com `-e` (traz os MACs). Falta acrescentar `-v` para o TTL e o tamanho, e
`-A -s 200` só quando a pessoa pede o conteúdo, porque isso pesa. O parser (`traffic-parse.ts`) ganha os campos,
e o `TrafficEvent` passa a carregar um objeto `camadas`. A animação de abrir as camadas pode ser a parte ousada:
o cartão "desmonta" o pacote em três faixas que deslizam.

**Riscos.** Com `-v` cada pacote vira duas linhas no tcpdump, então o parser precisa juntar as duas.

**Dificuldade:** média. **Veredito:** faça.

## 5. Gerador de caso e os próximos casos

**O que é.** Um `npm run novo-caso` que pergunta o id, a área e o nível e cria o YAML com todos os campos, o
cenário vazio no `integration.test.ts`, o desenho provisório e a linha da foto. Depois disso, casos novos.

**Por que ajuda.** O conteúdo é o produto. Cada caso hoje pede uns 10 arquivos tocados à mão, e esquecer um deles
só aparece no teste. Com o gerador, o tempo vai para a história e para o cenário, que é o que importa.

**Casos que valem a pena** (todos com relatório público para servir de fonte, que precisa ser lido antes):
- Certificado TLS vencido derrubando um serviço interno (houve vários incidentes públicos; escolher um com
  relatório). Ensina `openssl s_client` e datas de validade.
- Relógio errado (NTP parado) quebrando login por token. Ensina `date`, fuso e por que os servidores precisam
  concordar na hora.
- Disco cheio de inodes com espaço livre sobrando (`df -i`). Complementa o disco-cheio, que é sobre bytes.
- Processo morto pelo OOM killer, achado no `dmesg`.
- Porta já em uso depois de um deploy ("address already in use").
- Fila que cresce sem parar porque o consumidor caiu (precisa da ideia 12).
- Cache que expira tudo ao mesmo tempo e derruba o banco (precisa da ideia 12).
- Configuração ruim enviada para todas as máquinas de uma vez, e o deploy em etapas que teria segurado (a
  CrowdStrike de julho de 2024 tem relatório público).

**Dificuldade:** gerador fácil; cada caso é média. **Veredito:** faça sempre, intercalando com as outras ideias.

## 6. "Ver o fluxo" com a câmera seguindo o pacote

**O que é.** Hoje o fluxo anima o pacote no desenho inteiro e escreve os passos num painel. A versão nova
aproxima a câmera de cada salto, com o texto do passo ao lado do pacote, e no fim volta para o desenho inteiro.

**Por que ajuda.** Em casos grandes (servidor-esquecido, ssrf) o pacote fica pequeno e o olho não sabe onde
olhar. Com a câmera acompanhando, o fluxo vira uma explicação guiada, que é a parte "bem scriptada" que você
pediu.

**Como fazer.** O React Flow tem `setCenter(x, y, { zoom, duration })`. O `useFlowPlayback` já sabe em que cabo o
pacote está; basta mandar a câmera para o meio desse cabo a cada passo.

**Riscos.** Movimento de câmera dá enjoo em algumas pessoas. Com `prefers-reduced-motion` a câmera fica parada,
e um botão "Pular" encerra o fluxo.

**Dificuldade:** média. **Veredito:** faça.

## 7. Caderno de comandos da pessoa

**O que é.** Uma página que junta os comandos que a pessoa rodou de verdade nos labs, agrupados por caso, com a
explicação do comando quando ele existe no `toolbox` de algum caso. Vira uma cola pessoal.

**Por que ajuda.** Quem aprende Linux esquece a flag na semana seguinte. Rever "o que eu digitei quando resolvi
o firewall" ajuda mais que uma lista genérica, porque a pessoa lembra do contexto.

**Como fazer.** A imagem do projeto usa bash. Ao encerrar o lab, o servidor lê o `~/.bash_history` de cada
máquina e guarda no navegador junto com o progresso. As explicações vêm dos `toolbox` dos casos, comparando o
começo do comando.

**Dificuldade:** fácil. **Veredito:** faça.

## 8. Mentor por regras

**O que é.** Um comentário curto aparece no canto do terminal quando a pessoa roda algo arriscado ou que
costuma enganar: `chmod 777` ("funciona, mas qualquer usuário passa a poder apagar o arquivo"), `iptables -F`
("apagou todas as regras, inclusive as que protegiam o painel"), `rm -rf` fora de `/tmp`, `kill -9` no processo
errado.

**Por que ajuda.** É o que um colega experiente faria do lado. Ao contrário de um tutor com IA, as regras são
fixas, testáveis e não entregam a resposta do caso.

**Como fazer.** Usa a mesma leitura de histórico da ideia 7, mas logo depois de cada Enter. As regras ficam num
arquivo YAML (padrão, comentário, casos em que vale), e o texto segue o guia de escrita. Começar com umas 15
regras tiradas dos `mistakes` dos casos.

**Riscos.** Comentário demais vira ruído. Cada regra aparece uma vez por lab, e o modo Desafio desliga o mentor.

**Dificuldade:** média. **Veredito:** faça depois da 7.

## 9. Mapa de casos por área e nível

**O que é.** Na lista de casos, uma grade pequena com as áreas nas linhas e os níveis nas colunas. Cada caso é um
quadrado, cheio quando resolvido. Combina com a malha de pixels da marca.

**Por que ajuda.** Mostra o que a pessoa já domina e onde estão os buracos, sem número nem porcentagem. Quando o
catálogo chegar a 30 casos, a lista corrida fica longa e o mapa vira a navegação.

**Dificuldade:** fácil. **Veredito:** faça, mas sem contagem escrita do lado (a regra de interface continua).

## 10. Linha do tempo do incidente real

**O que é.** Nos 5 casos inspirados em incidentes (Cloudflare 2025, GitLab 2017, Knight Capital 2012, Capital One
2019, AWS 2025), a visão geral ganha uma linha do tempo curta: o que aconteceu, a que horas, e quando foi
resolvido, com o link do relatório.

**Por que ajuda.** Dá peso ao caso (a Knight Capital perdeu centenas de milhões de dólares em menos de uma hora,
segundo a SEC) e ensina a ler um postmortem de empresa grande.

**Riscos.** Cada data e hora precisa sair do relatório lido, nunca da memória. É trabalho de pesquisa, não de
código.

**Dificuldade:** média, quase toda de conteúdo. **Veredito:** faça.

## 11. Gráfico vivo de pedidos no balanceador

**O que é.** Enquanto o `carga` roda, o cartão do balanceador mostra uma barra por servidor com os pedidos de
cada um, e os erros em vermelho. Quando o app-2 cai e a checagem de saúde o tira da roda, a barra dele para de
crescer na frente da pessoa.

**Por que ajuda.** Torna visível o rodízio e a checagem de saúde, que hoje só aparecem no texto do `carga` e no
log.

**Como fazer.** O `mini-lb` já grava cada pedido em `/var/log/mini-lb.log` com o servidor escolhido e o código.
Um `tail -f` em stream (igual ao do tráfego) alimenta o gráfico.

**Dificuldade:** média. **Veredito:** faça junto com os próximos casos de arquitetura, não antes.

## 12. Fila e banco chave-valor na nuvem local

**O que é.** Dois serviços novos no mesmo estilo da `mini-nuvem`: uma fila (enviar, receber, apagar mensagem,
como o SQS) e um chave-valor com prazo de validade (como o Redis com TTL).

**Por que ajuda.** Sem eles não dá para fazer os casos de fila entupida e de cache, que são os clássicos de
arquitetura.

**Riscos.** Escrever isso em shell sobre `nc` funciona, como provaram a nuvem e o balanceador, mas o limite está
perto. Se a fila precisar de entrega garantida ou de muitas conexões ao mesmo tempo, vale considerar um binário
pequeno em Go na imagem do projeto.

**Dificuldade:** média cada. **Veredito:** faça antes dos casos que dependem deles.

## 13. Exportar o postmortem em Markdown

**O que é.** No fim do caso, um botão baixa um `.md` com a história, o que a pessoa respondeu no postmortem e os
comandos que ela usou.

**Por que ajuda.** Vira material de portfólio e de estudo, e é o formato que times de verdade usam para
postmortem.

**Dificuldade:** fácil. **Veredito:** faça.

## 14. Desenhos dos casos com movimento leve

**O que é.** Os SVGs próprios de cada caso ganham uma animação discreta, como um pacote indo e voltando ou uma
luz piscando no servidor.

**Por que ajuda.** Pouco. Agora a visão geral já tem a foto, e movimento nos dois disputa atenção com o texto.

**Dificuldade:** fácil. **Veredito:** talvez, só na lista de casos e só ao passar o mouse.

## 15. Tema escuro

**O que é.** Versão escura da interface, que respeita a preferência do sistema.

**Por que ajuda.** Quem passa a noite no terminal pede. Mas o branco é parte da identidade, e cada componente
(cenas, desenhos, fotos) precisaria ser revisto.

**Dificuldade:** média. **Veredito:** talvez, depois que o conteúdo crescer.

## 16. Testes de ponta a ponta no repositório

**O que é.** Os scripts de Playwright que usei nesta sessão (passeio pelo app, abas, colar, topologia, botões)
viram um `npm run e2e` local, com o servidor subindo sozinho.

**Por que ajuda.** Vários bugs desta sessão só apareceram rodando o app de verdade (captura morrendo, shell órfão,
máquina escondida atrás da barra). Sem isso, eles voltam.

**Riscos.** Não colocar no CI do GitHub, para não gastar seus créditos. Fica como comando local, igual ao
`test:docker`.

**Dificuldade:** média. **Veredito:** faça.

## 17. Rodar o app inteiro com um `docker run`

**O que é.** Uma imagem do próprio Homelab Sim que sobe com um comando, dando a ela acesso ao Docker da máquina.

**Por que ajuda.** Hoje é preciso Node, `npm install`, `npm run image` e `npm run dev`. Para alguém que está
começando no Linux, isso é a primeira barreira.

**Riscos.** Dar o `docker.sock` para um container é dar root na máquina, e isso precisa estar escrito com todas
as letras no README.

**Dificuldade:** média. **Veredito:** talvez, quando você for divulgar o projeto.

---

## O que eu não faria

**Editor visual de casos (18).** Parece produtivo, mas só você escreve casos hoje, e o YAML com o gerador da
ideia 5 resolve. Um editor visual custa muito e envelhece a cada mudança de schema.

**Tutor com IA online (19).** Pede chave de API, custa por uso e, principalmente, tende a entregar a resposta.
Isso mata o "aprender na dor". O mentor por regras (ideia 8) dá a maior parte do benefício sem esses problemas.

**Visual 3D ou isométrico (20).** É a ideia "ousada" mais tentadora e a que mais atrapalharia. Racks em 3D ficam
bonitos em print e confusos na hora de seguir um cabo. O desenho 2D atual mostra rede, cabo e pacote com
clareza, e o lugar certo para a ousadia é a animação que mostra algo real (ideias 1, 3, 4 e 6).

**Pontos, ranking e sequência de dias (21).** Vai contra a regra de interface sem contagem e troca a vontade de
entender pela vontade de marcar ponto. O mapa da ideia 9 mostra progresso sem isso.

**Narração com voz de IA (22).** Cada mudança de texto pede gerar o áudio de novo, o plano grátis do ElevenLabs
acaba em 3 imagens por dia, e quem estuda com terminal aberto raramente quer áudio.

**Foto nas lições.** As lições já têm cenas animadas que explicam o conceito. Foto ali enfeita e não ensina; ela
funciona nos casos porque mostra a pessoa e o lugar da história.

---

## Ordem que eu seguiria

1. Contadores do firewall (parte fácil da ideia 3) e caderno de comandos (7): ganhos rápidos.
2. Modo livre com caos (1): a maior mudança de experiência.
3. Portas vivas (2) e camadas do pacote (4): deixam o lab muito mais visual sem sair do que é real.
4. Gerador de caso (5) e 3 casos novos: TLS vencido, relógio errado e inodes.
5. Fila e chave-valor (12), gráfico do balanceador (11) e os casos de fila e cache.
6. Câmera no fluxo (6), mentor (8), mapa (9), linha do tempo (10) e exportar postmortem (13), conforme der.
7. Testes de ponta a ponta (16) em paralelo, sempre que uma ideia nova entrar.
