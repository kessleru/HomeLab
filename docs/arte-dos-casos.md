# Arte dos casos

O app tem um estilo de arte próprio: personagens de massinha que representam a infraestrutura (servidor,
roteador, nuvem, firewall, arquivo, banco de dados), soltos sobre fundo branco, sem cenário. A arte enfeita a
tela inicial, a visão geral de cada caso e as esperas; as cenas animadas das lições e os desenhos técnicos continuam no
estilo próprio deles, porque ensinam.

## Onde fica cada peça

- Cena do caso: `apps/web/public/casos/<id-do-caso>.webp` (1280 × 720, WebP qualidade 80). O YAML do caso tem
  `photo.alt`, que descreve a cena para quem usa leitor de tela. O teste
  `apps/web/src/illustrations/illustrations.test.ts` reprova caso sem cena ou sem `alt`.
- Separador de mãos dadas, ao lado do título "Casos": `apps/web/public/arte/separador.webp`. Fica com
  `mix-blend-multiply` para o fundo branco da imagem sumir em qualquer fundo claro.
- Loading (`components/ClayLoading`): `apps/web/public/arte/loading/`, com duas poses de cada personagem
  (`-calmo` e `-feliz`, braços para cima) e o bloco azul, todos com fundo transparente. As poses foram geradas
  numa imagem só para saírem iguais. A troca de pose é instantânea: se esmaecer, os dois pares de braços
  aparecem ao mesmo tempo.
- Ícones das áreas: `apps/web/public/arte/area-<area>.webp` (256 × 256, sobre branco).
- Artes do README (`docs/img/arte/`): fundo transparente, porque o GitHub mostra o README no tema escuro
  também. Recorte com `python3 scripts/recortar-arte.py original.png saida.webp 1200` (precisa de
  `pip install "rembg[cpu]"`; baixa o modelo `isnet-general-use`, uns 170 MB, na primeira vez). O modelo tira
  o fundo e a sombra do chão; recortar só pelo branco deixa sombra cinza e contorno claro no fundo escuro.
  O `birefnet-general` recorta melhor em tese, mas passa de 8 GB de memória e é morto pelo sistema.

## Receita

As imagens são geradas por IA (modelo `gpt-image-2.5-sunburst`, pelo Figma ou pelo ElevenLabs). Para ficarem
com cara de série, o pedido sempre começa e termina igual, e só o meio muda:

```
3D claymation-style illustration on a pure flat white background, isolated objects, no floor, no environment.
<a cena: personagens e o que estão fazendo>. Handmade clay texture with visible fingerprints, rounded chunky
shapes, bold saturated palette limited to tomato red, sunflower yellow, cobalt blue (#3B6EF5), mint green and
lilac, soft studio light, gentle contact shadows only under each object, generous white space around.
No text, no letters, no logos.
```

- A cena conta o problema com objetos que viram personagens: o firewall é um muro de tijolos de braços cruzados,
  o pacote é um cubo azul, o servidor velho usa um boné desbotado. Quem olha deve adivinhar o caso pela cena.
- Personagem tem rosto e emoção, porque a cena mostra a dor do caso. Ícone de área não tem rosto: é um objeto
  só, fácil de reconhecer em 40 px.
- Sempre fundo branco liso e nada de chão: a arte fica solta na página branca, sem caixa em volta.
- Nada de texto, número ou marca na imagem.
