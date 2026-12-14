# Fotos dos casos

Cada caso abre com uma foto da cena: quem sofre com o problema e onde. Ela fica em
`apps/web/public/casos/<id-do-caso>.webp` (1280 × 720, WebP qualidade 78) e o YAML do caso tem `photo.alt`, que
descreve a cena para quem usa leitor de tela. O teste `apps/web/src/illustrations/illustrations.test.ts` reprova
caso sem foto ou sem `alt`.

As fotos são geradas por IA (modelo `gpt-image-2.5-sunburst`, pelo ElevenLabs ou pelo Figma). Para todas ficarem
com cara de série, o pedido sempre começa e termina igual, e só o meio muda:

```
Documentary-style photograph, wide 16:9 framing. <a cena: lugar, hora, quem está fazendo o quê>.
Soft natural window daylight, muted neutral palette of off-white, warm grey and beige, with one subtle cobalt
blue accent (<um objeto azul da cena>). Shot on 35mm, shallow depth of field, calm and uncluttered composition.
No text, no logos, no readable screens, no signage.
```

- A cena mostra a pessoa da história no momento da dor (a dona da padaria ao telefone às 6h50), não o servidor.
- Cena de noite troca a luz do dia por "soft warm practical lamp light".
- O objeto azul repete o azul do app (#3B6EF5) sem chamar atenção: uma caneca, uma pasta, um cabo.
- Nada de texto, marca ou tela legível: a foto não pode contradizer o caso nem inventar um nome de empresa.
