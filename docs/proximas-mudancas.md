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
