# Motor de cenas

Toda animação das lições é um bloco `scene` em YAML. Não tem código de desenho para escrever: você descreve
peças, ligações, áreas e passos, e o app desenha, anima e valida. A galeria em `#/motor` mostra os exemplos de
`docs/cenas/` desenhados ao lado do YAML.

## Como uma cena é montada

```yaml
- type: scene
  caption: O caixa tenta falar com o estoque      # opcional, aparece acima da legenda
  scene:
    width: 640                                     # padrão 640
    height: 270                                    # padrão 300
    zones:  [...]                                  # áreas tracejadas (redes, salas, máquinas)
    nodes:  [...]                                  # peças
    links:  [...]                                  # ligações entre peças
    hidden: [...]                                  # ids que começam escondidos
    steps:  [...]                                  # passos, cada um com uma legenda
```

### Peças (`nodes`)

| Campo | O que é |
| --- | --- |
| `id` | Letras minúsculas, números e hífen. Único na cena. |
| `kind` | `pc`, `servidor`, `roteador`, `switch`, `nuvem`, `internet`, `banco`, `firewall`, `arquivo`, `pasta`, `processo`, `usuario`, `disco`, `caixa`. Escolhe o ícone. |
| `label` | Nome curto (cabe uns 14 caracteres numa peça de 132px). |
| `sub` | Segunda linha em fonte mono: IP, caminho, permissão, tamanho. |
| `x`, `y` | **Centro** da peça, em pixels da cena. |
| `w` | Largura, padrão 132. A altura é sempre 56. |
| `tone` | `normal`, `azul`, `ok`, `erro` ou `apagado`. |

### Ligações (`links`) e áreas (`zones`)

Ligação: `{ from, to, label?, style? }`, com `style: tracejado` para ligação que não existe de verdade ainda.
A linha sai da borda da caixa, não do centro.

Área: `{ id, label, x, y, w, h, tone? }`. Aqui `x` e `y` são o **canto superior esquerdo**. O rótulo fica no
canto de cima; deixe uns 40px de folga acima das peças que ficam dentro.

### Passos (`steps`)

Cada passo tem `say` (a legenda, aceita `código` e **negrito**) e pode ter:

| Campo | Efeito | Dura |
| --- | --- | --- |
| `show: [ids]` | Mostra peças, áreas ou ligações escondidas | até um `hide` |
| `hide: [ids]` | Esconde | até um `show` |
| `set: [{ id, label?, sub?, tone? }]` | Troca texto ou tom de uma peça | até outro `set` |
| `focus: [ids]` | Só essas ficam em evidência; o resto apaga | só no passo |
| `packet: { path, label?, fail? }` | Um pacote anda pelas peças do `path`, em ordem | só no passo |
| `marks: [{ on, text, tone }]` | Etiqueta em cima de uma peça (`info`, `ok`, `erro`) | só no passo |

Um pacote com `fail: true` para antes da última peça e ganha um X vermelho. Ligação de uma peça escondida
some junto com ela.

## O que o app confere antes de abrir

- Todo id citado em `show`, `hide`, `focus`, `marks`, `set` e `packet` precisa existir.
- Ids não se repetem entre peças, áreas e ligações.
- **O pacote só anda por ligação que existe.** Duas peças seguidas no `path` precisam estar ligadas
  (em qualquer direção). Se faltar, a mensagem diz qual par está sem ligação.

Os erros aparecem ao subir o servidor e no `npm run check`, com o caminho do campo (`steps.2.packet.path.1`).

## Medidas que funcionam

- Cena de 640 de largura comporta três peças numa linha com folga: centros em x = 120, 320 e 520.
- Para duas áreas lado a lado: `x: 30, w: 280` e `x: 340, w: 280`, peças em x = 170 e 480.
- Altura: 220 para uma linha de peças sem área, 270 com áreas, 300 ou mais para duas linhas (y = 100 e 220).
- Etiqueta (`marks`) fica 16px acima da peça; não ponha uma peça logo acima da outra se for usar etiqueta.

## Como escrever uma boa cena

- Um passo, uma ideia. Se a legenda precisa de duas frases longas, provavelmente são dois passos.
- Comece mostrando o cenário sem nada acontecendo (primeiro passo sem pacote), depois anime.
- Use `focus` para apontar onde olhar antes de animar.
- A legenda diz o que está acontecendo com os números da cena ("de `10.10.1.10` para `10.10.1.20`"), não
  repete o título da página.
- Para mostrar um problema e a correção, faça o passo que falha e depois o passo que passa, com as mesmas peças.
