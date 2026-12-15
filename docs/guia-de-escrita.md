# Guia de escrita: ensinar com cara de gente

Este guia vale para tudo que o Homelab Sim escreve para quem está aprendendo: lições, casos, dicas,
mensagens de erro, README. Ele junta o que a pesquisa diz sobre como as pessoas aprendem com o que se sabe
sobre texto que soa artificial. Quem escreve (pessoa ou IA) lê antes de começar e passa a checklist do fim
antes de dar o texto por pronto. Quando aprender algo novo sobre escrever bem aqui, atualize este arquivo.

## Para quem a gente escreve

Escreva para uma pessoa só: alguém que usa computador todo dia, talvez programe um pouco, e nunca configurou
uma rede nem leu um log de servidor. Ela é capaz e está com pressa. Não precisa de elogio nem de pena; precisa
entender o que está acontecendo e conseguir fazer.

Julia Evans resume o truque: escrever para uma pessoa específica (um colega, você mesmo de dois anos atrás)
produz texto que serve para muita gente. Escrever "para todo mundo" produz texto que não serve para ninguém.

Use o que a pessoa já sabe. Ela sabe o que é um endereço de casa, uma pasta no Windows, um site que não abre.
Parta daí em vez de começar do zero.

## A voz: conversa de colega

O jeito do Responde Aí funciona porque parece um colega mais velho explicando na mesa do lado. A pesquisa
confirma: texto em tom de conversa ensina mais que texto formal (princípio da personalização de Mayer, efeito
d = 0,79 em 2017).

- Fale com a pessoa: **você**, **a gente**. "A gente vai olhar a tabela de rotas" é melhor que "será
  analisada a tabela de rotas".
- Português do Brasil falado, com cuidado: "pra" e "tá" cabem numa explicação, "né" de vez em quando. Gíria
  forte, emoji e "Fala aí, galera!" no começo de toda página viram fórmula, e fórmula é o que tira a cara humana.
- **Antecipe a dúvida** antes que ela vire travamento: "Se você está achando estranho o servidor precisar de
  rota, calma, é exatamente esse o ponto." O Responde Aí faz isso o tempo todo ("Mas calma, eu te explico").
- **Puxe o que a pessoa já viu**: "Lembra do `/24` da lição de IP? É ele que decide isso."
- **Diga o que vale guardar e por quê**: "Guarde essa diferença de tempo, porque é ela que separa firewall de
  máquina desligada."
- **Admita o que fica de fora**: "Existe IPv6 também, mas aqui a gente fica no IPv4, que é o que você vai ver
  em 90% dos servidores." Isso tranquiliza mais do que fingir que o assunto acabou.
- Tenha opinião quando ela ajuda a decidir: "não faça isso em produção", "isso é gambiarra".

## Como montar uma página de lição

Uma página, uma ideia. Se a ideia precisa de duas telas de rolagem, provavelmente são duas páginas (princípio
da segmentação: material em pedaços que a pessoa controla ensina mais, d = 0,70).

Uma ordem que funciona quase sempre:

1. **Uma situação concreta** com gente, lugar e número: "O PC do caixa pede a página ao servidor `10.10.1.20`."
2. **O nome da coisa**, só depois que a pessoa viu a coisa: "esses endereços são os IPs".
3. **Como funciona**, com os números da situação, não com letras genéricas.
4. **Um desenho ou um terminal** que mostra exatamente o que o texto acabou de dizer.
5. **O que dá errado na prática** e como aparece na tela.
6. **A pessoa faz** na máquina de treino.

Termos novos aparecem antes de serem usados (pré-treino). Quando um termo aparece pela primeira vez, ele vem em
negrito, explicado na mesma frase. Depois disso, **use sempre o mesmo termo**: se começou com "gateway", não
troque para "porta de saída" e depois "roteador padrão". Trocar de palavra para não repetir é um vício de texto
gerado e confunde quem está aprendendo, que acha que são três coisas.

## Explicar sem cortar

O objetivo é a pessoa **entender**, não ler pouco. Corte repetição e enfeite; não corte o passo que falta.

- **Explique o porquê**, não só o quê. "O DROP faz o navegador esperar porque o pacote some sem resposta, e o
  navegador não tem como saber se ainda vem algo."
- **Mostre a conta.** "70 ÷ 64 = 1, sobra 6. 1 × 64 = 64. A rede é `.64`." Conta pela metade ("é só fazer a
  divisão") é onde a pessoa trava.
- **Um exemplo resolvido antes do exercício** (efeito do exemplo resolvido: iniciante aprende mais vendo uma
  solução passo a passo antes de tentar sozinho).
- **Analogia de uma frase só**, e só quando ela é verdadeira no ponto que importa. Julia Evans: analogia grande
  ("a rede é como uma cidade, com bairros, correios...") cansa e engana. "Um bit a mais corta a rede pela
  metade" dispensa analogia.
- **Mantenha o jargão, explicado.** Trocar "gateway" por "portão" deixa a pessoa sem a palavra que ela vai
  pesquisar e ouvir no trabalho. Diga a palavra certa e explique na mesma frase.
- **Seja verdadeiro.** Simplificar é escolher o que dizer, não dizer algo falso. Se o lab simplifica algo
  (o token de metadados sem PUT, o `ip_forward` que já vem ligado), diga que simplifica.
- **Frases com até umas 20 palavras na média**, na ordem direta (quem faz, o que faz, em quê), voz ativa,
  verbo em vez de substantivo ("configure" em vez de "realize a configuração"). Média não é teto: uma frase
  longa e bem ligada é melhor que três picotadas (veja "Frase inteira, sem comer palavra").

## O nível de explicação das lições

O Otávio leu a primeira lição como aluno e travou em cada coisa que o texto dava por sabida: o que é o `-br`,
o que é a "placa de mentira", o que é a "rede da loja", se o servidor era o do estoque. Toda lição segue este
nível, do mesmo jeito:

- **Apresente o lab antes de usar.** A primeira página que fala da prática mostra quem é quem: cada máquina,
  o que ela faz na história, o IP dela e em que rede está. Uma cena ou uma tabela, com os mesmos nomes da
  máquina de treino. Nenhum nome de máquina ou de rede aparece no texto antes de ter sido apresentado.
- **Todo comando é desmontado** na primeira vez: o programa (`ip` é o programa que mostra e muda a rede), o
  subcomando (`addr`, de *address*, endereço), cada flag (`-br`, de *brief*, resumido) e cada argumento.
  Escreva de onde vem a abreviação quando ela vier do inglês, porque é isso que faz a pessoa lembrar.
- **Toda saída é lida coluna por coluna**, numa tabela ou numa lista, com a linha de verdade copiada do lab.
  Se aparece algo estranho na saída (`@if8`, `UNKNOWN`), explique; a pessoa vai ver aquilo no lab e vai travar.
- **Todo termo é definido**, e definir é dizer o que a coisa é e o que ela faz, não dar um apelido. "Placa de
  mentira" não explica nada; "uma interface que existe só no software, sem cabo, e devolve para a própria
  máquina tudo que recebe" explica.
- **Mostre o que tem por baixo** quando o texto cita algo que a pessoa não consegue imaginar ("32 bits em
  pedaços de 8"): faça a conversão de um exemplo inteiro, com a tabela de valores, em vez de só afirmar.
- **Diga o que a pessoa vai ver no computador dela**, quando for diferente do lab (`enp3s0` e `wlp2s0` no
  Linux Mint em vez de `eth0`).
- Tem espaço. Se a explicação ficou longa, divida em mais páginas; não corte o passo.

## Exemplos de verdade

- Comece de um caso real e tire o que não importa (Julia Evans). IP, nome de arquivo, hora, saída de comando.
- **Saída de terminal precisa ser a saída de verdade**, copiada de um lab. Se for adaptada, os números têm de
  bater com o resto da página.
- Use os mesmos números do começo ao fim da página. Se o caixa é `10.10.1.10` no texto, é `10.10.1.10` no
  desenho e no terminal.
- Empresas inventadas para exemplo são pequenas e brasileiras (padaria, gráfica, distribuidora de café), com
  pessoas com nome. Incidentes reais só com fonte lida e link.

## Desenho e texto juntos

O motor de cenas existe por causa destes princípios (Mayer e a teoria da carga cognitiva):

- **Palavra perto do desenho.** A legenda de cada passo diz o que está acontecendo naquele quadro. Não descreva o
  desenho num parágrafo separado lá em cima.
- **Um passo, uma coisa acontecendo.** Animação demais de uma vez se perde (informação passageira); a pessoa
  avança no ritmo dela.
- **Aponte para onde olhar** antes de animar: `focus`, uma etiqueta, um tom.
- **Nada decorativo.** Se um elemento do desenho não ajuda a entender, ele sai (princípio da coerência).
- **Erro e acerto lado a lado**: o passo que falha e o passo que funciona, com as mesmas peças.

## Prática: a pessoa faz

A lição ensina pela prática, não por pergunta. O bloco `try` pede uma ação numa máquina de verdade e confere na
própria máquina. Regras do Diátaxis para tutorial que valem aqui:

- **Diga o que a pessoa vai ver**: "o wget fica parado uns segundos e desiste". Mostre a saída esperada.
- **Avise o sinal de que deu errado** e o que provavelmente foi: "se aparecer `Permission denied`, você está como
  outro usuário".
- **Pouca explicação dentro da tarefa.** Explicação vai antes, no texto da página. Na tarefa, o objetivo, o
  comando e o que cada flag faz.
- **Toda flag explicada** na primeira vez que aparece, em português simples.
- O `done` (mensagem de sucesso) conta o que a pessoa acabou de ver acontecer, com os números do lab. Não é
  parabéns.
- O `failHint` diz o que conferir, com o comando. Nada de "tente novamente".

## Referência: o Cloudflare Learning Center

As páginas de aprendizado da Cloudflare (por exemplo "What is DNS?" e a do modelo OSI) são o modelo de explicação
de conceito deste projeto. Use o jeito delas, não o texto: copiar trechos é proibido, e o link vai em `concept.links`
para quem quiser ler a original. O que elas fazem e a gente imita:

- **Primeira frase define.** "O DNS transforma nomes em endereços IP." Antes de qualquer história ou exceção.
- **Uma analogia por peça, e só quando ajuda.** Na página de DNS cada servidor ganha a sua (lista telefônica,
  bibliotecário, índice da biblioteca). A analogia vem uma vez, numa frase, e depois o texto usa o nome técnico.
- **O desenho vem logo depois do texto que ele mostra**, com uma legenda curta dizendo o que olhar. Desenho que só
  enfeita não entra.
- **Processo é lista numerada.** "Os 8 passos de uma consulta DNS" é mais fácil de seguir que um parágrafo.
- **Sigla é escrita por extenso na primeira vez**: "ICMP (Internet Control Message Protocol)".
- **Um exemplo que atravessa a página**, com nomes e números (na página do OSI, um e-mail descendo e subindo as
  camadas). Aqui: a padaria, o caixa, 10.10.1.10.
- **Admite a simplificação.** Quando o modelo não bate com a realidade, a página diz ("a internet de hoje não segue
  o OSI à risca"). A gente faz o mesmo: "na vida real o DHCP entrega essa rota".
- **Termina no último fato**, sem resumo.

Outras fontes boas no mesmo espírito, para estudar o jeito de explicar e para pôr nos links:

- **MDN** (Mozilla), para web e HTTP: o "Overview of HTTP" mostra o pedido e a resposta como mensagens de texto
  antes de falar de qualquer detalhe.
- **AWS "What is"** (aws.amazon.com/what-is e as páginas de cada serviço): definem em uma frase e usam uma analogia
  por peça (o resolvedor de DNS é um concierge de hotel).
- **DigitalOcean Community**: tutoriais de Linux e rede que mostram o comando, a saída de verdade e o que ela quer
  dizer, na ordem em que você digitaria.

Uma diferença: lá os títulos são perguntas ("How does DNS work?"). Aqui o título das páginas de lição diz o assunto,
porque a pessoa navega por eles numa lista.

## Frase inteira, sem comer palavra

Este é o vício que mais apareceu nos textos do projeto, e quem lê percebe na hora. Exemplos reais que tivemos de
refazer:

| Truncado | Inteiro |
| --- | --- |
| "Nos celulares dos clientes, tudo normal." | "Nos celulares dos clientes o site abre normalmente." |
| "O estranho: digitando o IP, a página abre na hora." | "Se ela digita o IP do servidor novo, a página abre na hora." |
| "Sábado, 6h50. A dona Cida liga." | "A dona Cida liga às 6h50 de um sábado." |
| "Ontem o Paulo mexeu no banco. No proxy ninguém tocou." | "O Paulo mexeu nas permissões do banco ontem à tarde, mas ninguém mexeu no proxy." |
| "Esconde o defeito sem consertar." | "Subir o limite só esconde o defeito, porque o arquivo continua com tudo duplicado." |

**Por que isso acontece.** Três motivos se somam:

1. **Compressão.** Modelos ajustados para seguir instruções escrevem num estilo cheio de substantivos e com
   informação apertada, mesmo quando pedem tom de conversa (Reinhart et al., PNAS 2025). O resultado é bloco de
   substantivo sem verbo ("tudo normal", "rede pronta") e artigo engolido. Os guias anti-IA chamam isso de
   *over-compression* e mandam escrever a frase de volta, com verbo e artigo.
2. **Encenação.** Frase curtinha solta ("No proxy ninguém tocou.", "O estranho:") existe para criar batida e
   suspense, não para dar informação. O guia do humanizer descreve isso como pedir que o leitor pare num ponto
   em vez de acrescentar algo a ele. Funciona na primeira vez e vira tique na terceira.
3. **Correção demais.** Regras como "frase curta" e "sem conectivo vazio", aplicadas com força, picotam o texto.
   O guia de sinais de IA do hrih.si lista isso como vício novo: fragmento no lugar de toda frase longa, e
   "porque" e "então" apagados até o raciocínio cair. Em português isso tem nome na aula de redação: **texto
   truncado**, quando a frase termina de forma abrupta ou fica sem ligação clara com a anterior.

**A regra.**

- Toda frase tem **sujeito e verbo**, em ordem direta (quem faz, o que faz, em quê). Os guias de linguagem
  simples do governo pedem exatamente isso.
- Ideia que depende da anterior **se liga a ela** com o conectivo que diz a relação (porque, mas, então, por
  isso, se), em vez de ficar sozinha depois de um ponto.
- **Frase curta só quando traz um fato novo.** "O ping passa." traz. "Nada." não traz.
- **Varie o tamanho pelo sentido**, não por regra. Texto humano alterna frase curta e frase longa; texto de modelo
  tende a ficar todo no mesmo tamanho (estudos de "burstiness", como o da TextPulse com 60 mil textos). Não force
  a variação: escreva cada frase do tamanho que a ideia pede.
- Abra a história pelo que acontece, com a pessoa fazendo algo ("A dona Cida liga às 6h50 de um sábado"), e não
  por um fragmento de dia e hora. Se todo caso abre com "Segunda, 9h.", vira fórmula.
- Leia em voz alta. Se você não falaria aquela frase para um colega na mesa do lado, reescreva.

**Ferramenta.** `scripts/revisar-frases.py` usa o spaCy (analisador de gramática do português) para listar frase
sem verbo, frase curta solta em texto corrido e dois-pontos de efeito. O etiquetador às vezes erra (marca "Mostra"
como substantivo), então a lista é para revisar com calma, não um teste que reprova:

```sh
pip install spacy && python -m spacy download pt_core_news_md
node scripts/textos.mjs > /tmp/textos.json && python3 scripts/revisar-frases.py /tmp/textos.json
```

## O que soa artificial (e o que fazer no lugar)

Isto vem dos guias de "AI slop" (Wikipedia, Dynatrace, Anti-Slop Guide, skills humanizer, stop-slop, unslop e
deslop). O teste automático pega parte; a revisão pega o resto.

| Vício | Exemplo | No lugar |
| --- | --- | --- |
| Contraste fabricado | "Não é só uma porta. É a entrada do programa." | Diga o que é: "A porta leva o pedido até o programa certo." |
| Trio por hábito | "rápido, simples e seguro" | Os itens que são verdade, quantos forem. |
| Frase de efeito no fim | "E é aí que mora o perigo." | Termine no último fato. |
| Anúncio | "Nesta lição vamos entender...", "Vamos lá!" | Comece pelo conteúdo. |
| Resumo que repete | "Em resumo, o IP identifica a máquina." | Apague. |
| Sinônimo girando | gateway, depois portão, depois roteador padrão | O mesmo termo sempre. |
| Frases picadas | "O pacote sai. Chega. Some." | Junte com o conectivo: "O pacote sai e chega, mas a resposta some." |
| Frase sem verbo | "Nos celulares, tudo normal." | "Nos celulares o site abre normalmente." |
| Dois-pontos de suspense | "O estranho: pelo IP abre." | "Pelo IP, a página abre na hora." |
| Importância inflada | "um conceito fundamental", "crucial" | Mostre o efeito: "sem isso, a resposta não volta". |
| Generalidade | "em muitos casos", "diversos fatores" | O caso, o fator, o número. |
| Fato inventado | "estudos mostram", porcentagem sem fonte | Fonte lida, ou tire. |
| Negrito decorativo | negrito em toda frase | Negrito só no termo novo e no aviso. |
| Título repetido na 1ª frase | "## Portas" / "Portas são..." | A primeira frase já avança. |
| Travessão | "o pacote — que vem do caixa — chega" | Vírgula, parênteses ou ponto. |

Cuidado com o exagero contrário: regras anti-IA aplicadas com raiva produzem texto seco e telegráfico, que
também não ensina. O alvo é um colega explicando bem, não um telegrama.

## Interface

- Botão diz o que faz: "Ligar a máquina de treino", "Conferir na máquina". Nada de "Enviar" ou "OK".
- Cada rótulo aparece uma vez por tela. Título e subtítulo não repetem a mesma ideia.
- Erro diz o que fazer, com o comando: "Rode `sudo usermod -aG docker $USER` e entre de novo na sessão."
  Erro não pede desculpa e não é vago.
- Tela vazia é um convite para agir, não um lamento.

## Antes e depois

**Antes** (cara de IA):
> O firewall desempenha um papel fundamental na segurança da rede, controlando o tráfego de entrada e saída.
> Não é apenas uma barreira: é um sistema inteligente de regras. Vamos explorar como ele funciona!

**Depois**:
> No Linux, quem decide se um pacote entra é o kernel, seguindo uma lista de regras que você escreve com o
> `iptables`. A lista é lida de cima para baixo, e a primeira regra que combina com o pacote decide o que
> acontece com ele. Se nenhuma combina, vale a regra padrão da lista.

**Antes** (cortado demais):
> Use `/26`. Rede `.64`, broadcast `.127`.

**Depois**:
> Uma `/26` tem 64 endereços. Para achar a rede de `192.168.10.70/26`, divida o último número por 64: dá 1 e
> sobra 6. Multiplique de volta, 1 × 64 = 64, e a rede é `192.168.10.64`. O broadcast é o último endereço antes
> da próxima rede: 64 + 64 − 1 = 127.

## O que mais a pesquisa diz

- **A maldição do conhecimento** (Steven Pinker, *The Sense of Style*): quem sabe o assunto esquece o que é não
  saber, e por isso pula passos, usa sigla sem explicar e não descreve o que está vendo. Tentar "se colocar no
  lugar" ajuda pouco. O que funciona é **mostrar o rascunho para alguém do público** e **reler depois de um
  tempo**. No projeto: rode a lição na máquina de treino como se fosse a primeira vez, e peça para alguém que não
  é da área ler uma página.
- **Estilo clássico** (Pinker, a partir de Thomas e Turner): o texto é uma janela; quem escreve aponta para algo
  e faz o leitor ver. Escreva sobre o pacote, o arquivo, o comando, não sobre "o conceito de" ou "a abordagem de".
- **Substantivo zumbi** (Helen Sword, citada por Pinker): "realizar a configuração", "efetuar a verificação".
  Use o verbo: "configure", "confira".
- **Dado conhecido antes do novo**: comece a frase pelo que o leitor já tem na cabeça e termine no que é novo.
  "O caixa manda o pacote para o gateway. O gateway é o roteador `.1`." flui melhor que o contrário.
- **Coerência**: nomeie as peças do mesmo jeito do começo ao fim e deixe claro como cada frase liga com a
  anterior (porque, então, mas, por exemplo).
- **História que corresponde ao computador** (howdns.works): quando contar uma história, cada passo dela precisa
  ser algo que acontece de verdade na máquina. É o que o motor de cenas faz.
- **As cinco opções que resolvem 90%** (Julia Evans, zines de rede): ensine o comando com as opções que a pessoa
  vai usar de verdade, não a página de manual inteira. Mostre que existe mais, com o link.
- **Linguagem dialogada** (guia da Enap para conteudistas): "você" e ordem direta (sujeito, verbo, complemento),
  com situações concretas da prática profissional.
- **Legibilidade em português**: o índice de Flesch adaptado por Martins et al. (1996) cai cerca de um ponto a
  cada palavra a mais na frase média. Mire em frases de 15 a 20 palavras na média; o teste do projeto reprova
  lição com média acima de 22 ou frase com mais de 45 palavras. Índice mede tamanho, não clareza: ele não
  substitui a revisão.
- **Tentar antes de ser ensinado** (falha produtiva, Sinha e Kapur 2021, 53 estudos, g = 0,36): problema antes
  da explicação ajuda a entender e a transferir. Nos casos isso já acontece (o incidente vem antes da
  explicação). Nas lições, uma tarefa curta antes da explicação funciona quando a pessoa já tem como tentar.
- **Feedback que diz o próximo passo**: a revisão de 101 ferramentas de exercício (Keuning et al., 2018) achou
  que a maioria só aponta o erro. O `failHint` aqui sempre diz o que conferir e com qual comando.

## Checklist antes de publicar

Leia o texto em voz alta, inteiro. Depois confira:

- [ ] Dá para dizer em uma frase o que a pessoa consegue fazer depois desta página?
- [ ] Começa com uma situação concreta, com número ou nome?
- [ ] Todo termo novo é explicado na primeira vez, e depois o mesmo termo é usado sempre?
- [ ] As contas e os passos estão inteiros, sem "é só fazer"?
- [ ] O desenho e o terminal mostram os mesmos números do texto?
- [ ] Antecipei a dúvida mais provável nesta página?
- [ ] A prática diz o que a pessoa vai ver e como saber se deu errado?
- [ ] Nenhuma frase serviria igual para outro assunto?
- [ ] Nenhuma frase repete outra com palavras diferentes?
- [ ] Toda frase tem sujeito e verbo, e as ideias que dependem uma da outra estão ligadas por conectivo?
- [ ] Rodei o `scripts/revisar-frases.py` e olhei cada frase marcada?
- [ ] Sem travessão, sem trio por hábito, sem contraste fabricado, sem fecho de efeito?
- [ ] Os fatos de incidente têm link para uma fonte que eu li?
- [ ] Releio amanhã, ou alguém fora da área leu e entendeu?
- [ ] `npm run check` passou (inclui o teste de estilo e o de legibilidade)?

## Fontes

- Julia Evans: [Patterns in confusing explanations](https://jvns.ca/blog/confusing-explanations),
  [Write good examples by starting with real code](https://jvns.ca/blog/2021/07/08/writing-great-examples),
  [Teaching by filling in knowledge gaps](https://jvns.ca/blog/2021/09/20/teaching-by-filling-in-knowledge-gaps)
- Diátaxis: [Tutorials](https://diataxis.fr/tutorials) e [Explanation](https://diataxis.fr/explanation)
- Richard Mayer, [Using multimedia for e-learning](https://onlinelibrary.wiley.com/doi/full/10.1111/jcal.12197) (2017)
- [Lei nº 15.263/2025](https://www.in.gov.br/web/dou/-/lei-n-15.263-de-14-de-novembro-de-2025-669256398), Política
  Nacional de Linguagem Simples (art. 5º, técnicas de redação)
- [Manual de Linguagem Simples do governo federal](https://www.gov.br/gestao/pt-br/acesso-a-informacao/estrategia-e-governanca/estrutura-de-governanca/arquivos/Manualdelinguagemsimples_comoplanejardesenvolveretestartextosquefuncionam.pdf)
- [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) e
  [guia da Dynatrace](https://styleguide.dynatrace.com/docs/best-practices/remove-ai-writing-patterns-from-content)
- [Anti-Slop Writing Guide](https://github.com/louisfb01/ai-engineering-cheatsheets/blob/main/Anti_Slop_AI_Writing_Guide.md),
  [humanize-skill](https://github.com/ameenmo/humanize-skill), [stop-slop](https://github.com/hardikpandya/stop-slop),
  [unslop](https://github.com/nattergabriel/unslop), [deslop](https://github.com/brandon-kaplan/deslop)
- Steven Pinker, [The source of bad writing](https://stevenpinker.com/files/pinker/files/documents/the-source-of-bad-writing.pdf)
  e [Why academics' writing stinks](https://stevenpinker.com/files/pinker/files/pinker_2014_why_academics_writing_stinks.pdf)
- [How DNS works](https://howdns.works/) e [zines de Julia Evans](https://wizardzines.com/comics/every-linux-networking-tool-i-know/)
- [Guia Enap para conteudistas: escrita](https://sites.google.com/enap.gov.br/enap-conteudista-ead/elabora%C3%A7%C3%A3o-de-conte%C3%BAdos/escrita)
- [Análise de Legibilidade Textual](https://legibilidade.com/sobre) (Flesch adaptado ao português)
- Sinha e Kapur, [When problem solving followed by instruction works](https://journals.sagepub.com/doi/full/10.3102/00346543211019105) (2021)
- Keuning et al., [Automated feedback generation for programming exercises](https://dl.acm.org/doi/10.1145/3231711) (2018)
- Exemplos de voz: resumos e resoluções do [Responde Aí](https://www.respondeai.com.br/conteudo/programacao/python/numeros/1935)
- Reinhart et al., [Do LLMs write like humans? Variation in grammatical and rhetorical styles](https://www.pnas.org/doi/full/10.1073/pnas.2422455122), PNAS (2025)
- [humanizer](https://github.com/blader/humanizer/blob/main/SKILL.md) (encenação, frases de efeito) e
  [avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing/blob/main/references/patterns.md) (fragmentos sem sujeito)
- [Signs of AI writing, and how to fix each one](https://hrih.si/articles/signs-of-ai-writing) (hrih.si, nov/2026), seção sobre correção demais
- TextPulse, [Sentence-length burstiness in AI rewriting](https://textpulse.ai/research/ai-burstiness-sentence-length) (2026)
- Corrija-me, [O que é truncamento de texto na redação](https://www.corrijame.com.br/redacao-dissertativa/o-que-e-truncamento-de-texto-na-redacao-e-como-evita-lo)
- Guias de linguagem simples: [Enap](https://repositorio.enap.gov.br/bitstream/1/5258/1/Guia-para-revisa%CC%83o-de-documentos.pdf),
  [Goiás (Expresso)](https://goias.gov.br/administracao/wp-content/uploads/sites/27/2022/11/DiretrizesDaLinguagemSimplesAplicadaEXPRESSO-2025.07.17.pdf)
- Cloudflare Learning Center: [What is DNS?](https://www.cloudflare.com/learning/dns/what-is-dns/) e
  [What is the OSI model?](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/), estudadas pela estrutura
- [MDN, Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview); [AWS, What is DNS?](https://aws.amazon.com/route53/what-is-dns/);
  [DigitalOcean, An Introduction to Networking Terminology](https://www.digitalocean.com/community/tutorials/an-introduction-to-networking-terminology-interfaces-and-protocols)
