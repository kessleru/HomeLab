# Próximas mudanças

Lista do que o Otávio pediu e ainda não foi feito, com a sugestão de como fazer. Quando um item ficar pronto,
ele sai daqui (o histórico fica no git).

## Desafios de lógica

Desafios em que o comando sozinho não resolve: a pessoa precisa de uma ideia de programação ou de teoria da
computação. Entram nas missões do dia como os outros (`challenges/*.yaml`), com teste em
`apps/server/test/challenges.docker.test.ts`. Tudo precisa rodar no BusyBox do `alpine:3.20`.

Base comum que falta:

- **Limite de tentativas.** A busca binária precisa contar quantas vezes a pessoa testou. Sugestão: o script de
  teste grava o contador em `/var/lib/<desafio>/tentativas` (dono root, 600) e se recusa a rodar depois do limite;
  um `reinicia-teste` zera. Não precisa mudar o schema.
- **Tema novo `logica`** ("Lógica") em `CHALLENGE_THEMES`, para não misturar com `scripts`.
- **Dicionário:** entradas para os conceitos que aparecem nos chips (`busca binária`, `XOR`, `módulo 11`...),
  explicando a ideia com um exemplo pequeno, sem a resposta do desafio.

| # | Nível | Conceito | Desafio | Como montar |
|---|---|---|---|---|
| 1 | Intermediário | Busca binária | 200 versões, uma quebrou, só 8 testes | `/srv/versoes/v001..v200` e um script `testa N` que diz `ok` ou `quebrado` (quebra a partir da versão sorteada) e conta as tentativas. Flag na saída quando acerta a primeira quebrada. Mostrar que 2⁸ = 256 ≥ 200. Ligação com `git bisect`. |
| 2 | Avançado | Máquina de estados | A catraca que girou travada | Log com milhares de eventos `travada`, `destravada`, `girou`. Uma transição inválida (girou sem destravar). Resposta: o horário da linha. Solução com `awk` guardando o estado numa variável. |
| 3 | Intermediário | Pilha | A chave que fecha o que não abriu | Configuração com blocos `{ }` aninhados e um `}` sobrando. Resposta: o número da linha. Solução com `awk` somando 1 no `{` e tirando 1 no `}`, parando quando fica negativo. |
| 4 | Avançado | XOR | A flag cifrada com um byte | Arquivo binário = flag XOR chave de 1 byte sorteada. Pista: começa com `flag{`. `xxd -p` mostra os bytes; o `awk` do BusyBox tem `xor()`. Chave = primeiro byte XOR `0x66`. |
| 5 | Intermediário | Dígito verificador | O pedido verdadeiro | 500 códigos de 9 dígitos + 1 verificador; só um tem o verificador certo pelo módulo 11 (pesos 2 a 10, como o CPF). Resposta: o código. Solução com `awk` e `substr`. |
| 6 | Iniciante | Bases numéricas | A porta anotada em binário | Bilhete com a porta em binário; `mini-web` nessa porta entrega a flag. Conversão de cabeça ou com `echo $((2#0111101001101001))`. |
| 7 | Intermediário | Hash como identidade | As fotos repetidas | 300 arquivos com nomes diferentes, alguns iguais por dentro. Resposta: quantos grupos de cópias, ou o nome da cópia da foto X. `sha256sum * \| sort \| uniq -w64 -D`. |
| 8 | Avançado | Grafo com ciclo | O caminho até o cofre | Pastas ligadas por links simbólicos, com links que voltam para trás. Flag no fim do caminho. `find -L` avisa sobre o laço; `readlink -f` mostra onde cada link cai. |

## Desenhos das lições (cenas) quebrados

Visto na lição de IP (cena das três máquinas e das duas redes):

- **Caixa saindo da cena:** a "Rede do estoque 10.10.2.0/24" é cortada na borda direita, e o "PC do estoque" junto.
- **Texto maior que o cartão:** o nome "Servidor da loja" passa por cima da borda do cartão.
- **Etiqueta do pacote em cima do cartão:** o `.10 → .20` do pacote animado fica sobre o "Servidor da loja".

Como fazer:

- Revisar todas as cenas de `lessons/*.yaml`, uma por uma, em duas larguras: a do painel da lição no notebook
  (~1280 px de tela) e numa janela estreita.
- **Cortes:** a cena precisa caber na largura do bloco. Ou ela escala inteira (`viewBox` com `width: 100%`), ou o
  teste reprova a cena mais larga que a área útil. Hoje o `cenas-layout.test.ts` confere caixa contra a cena, mas
  não a cena contra o espaço onde ela é desenhada.
- **Texto:** o teste precisa medir o texto. Com uma tabela de largura por caractere da fonte (Inter 14 px
  semibold e mono 12 px), ele reprova o nome ou o IP que não cabe no cartão, e a cena ganha cartão mais largo ou
  nome em duas linhas.
- **Etiqueta do pacote:** posicionar acima do fio, no meio do caminho, e nunca sobre um cartão. Também vai para o
  teste: o retângulo da etiqueta não pode cruzar o de nenhum cartão.
- Depois do teste, tirar um print de cada cena e olhar (uma vez, no fim).

## Mais lições

Faltam lições de web e de deploy. Sugestão de trilha nova, no mesmo nível das lições de rede (lab de verdade,
comandos dissecados, saída real):

- **Web:** o que acontece num pedido HTTP (método, caminho, cabeçalhos, status) lido com `wget -S` e `nc`;
  status 200/301/404/500 e o que cada um diz; cabeçalhos que importam (Host, Content-Type, Cache-Control);
  cookies e sessão; HTTPS e certificado (o que o cadeado prova); proxy reverso na frente da aplicação.
- **Deploy:** o que é publicar uma versão (copiar, reiniciar, conferir); variáveis de ambiente e arquivo `.env`;
  processo que cai e sobe de novo (supervisão); logs da aplicação; deploy sem derrubar (duas versões atrás do
  balanceador, já existe o `mini-lb`); voltar para a versão anterior (rollback); containers e imagens.
- Cada lição nova ganha `try` com solução testada em `integration.test.ts`, como as de hoje.

## Dicionário de comandos

- **Página própria** (`#/comandos`): lista de todos os comandos com busca, aberta pelo início e por um link
  "ver no dicionário" na explicação dos chips. Dá para reler qualquer comando quando quiser, fora de missão.
- **Explicar melhor e com as variações:** cada entrada passa a ter, além do uso básico, as variações comuns com
  exemplo e saída real (`grep -E`, `grep -o`, `grep -A 2`; `ls -R`, `ls -S`; `find -mtime`, `-size`, `-exec`;
  `sort -k`, `-t`...), e a diferença entre o BusyBox (Alpine) e o GNU (Ubuntu, Mint) quando ela existe.
- Entradas com seções: "Para que serve", "Variações", "Erros comuns", "No Ubuntu e no Mint". Na missão aparece só o
  começo, com o link para o resto.

## Missão: a coluna da esquerda empurra o terminal

Visto na Flag 2 (Ache a diferença): com a coluna dos passos estreita, o comando comprido do exemplo do `diff`
não cabe. Em vez de quebrar, ele alarga o cartão, o cartão passa por baixo do terminal e o terminal perde a
parte da direita (a linha do `ls -l` termina em `17 De`). Para ler tudo, hoje é preciso alargar muito a coluna.

Como fazer:

- **Achar quem alarga:** os passos ficam numa lista em grade (`<ol className="grid">`), e item de grade não encolhe
  abaixo do conteúdo. O `min-w-0` foi posto só no `aside`; falta nos filhos (`grid-cols-[minmax(0,1fr)]` na lista
  ou `min-w-0` em cada passo). Aí o terminal volta a ter a largura que sobra.
- **Quebrar o comando do exemplo:** no bloco escuro, o comando quebra a linha (`white-space: pre-wrap` e
  `overflow-wrap: anywhere`) em vez de rolar para o lado. A saída continua sem quebra, porque colunas (como as do
  `ls -l`) não podem desalinhar; ela rola dentro do bloco.
- **Exemplos menores:** o do `diff` usa dois `printf` antes do comando. Melhor mostrar só o `diff a.conf b.conf`
  com o conteúdo dos dois arquivos acima, ou trocar por arquivos que já existem na máquina.
- **Terminal quebrando linha:** pedido do Otávio. Linha comprida no terminal (saída do `ls -l`, caminho longo) tem
  que quebrar e continuar embaixo, sem sumir na borda, em qualquer largura. O xterm quebra pelo número de colunas
  que recebe; hoje ele recebe colunas a mais porque a área dele foi empurrada para fora da tela. Conferir também
  que, ao arrastar a divisória, o xterm recalcula as colunas (`fit`), avisa o servidor (`resize` do TTY) e
  rearranja as linhas que já estavam na tela.
- **Teste:** no navegador sem tela, abrir cada passo de uma missão com a coluna em 340 px e conferir que nenhum
  elemento da coluna passa da largura dela (`scrollWidth <= clientWidth`) e que o terminal fica todo visível.
