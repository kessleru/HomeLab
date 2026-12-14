// Gera docs/banner.svg e docs/banner-escuro.svg: a palavra HOMELAB surgindo de uma malha de pixels, com animação
// em CSS (o GitHub roda animação CSS dentro de SVG mostrado como imagem). Usa o mesmo desenho do hero do app.
// A versão escura é para o tema escuro do GitHub (o README escolhe com <picture> e prefers-color-scheme).
// Uso: npm run build -w @homelab/shared && node scripts/banner.mjs
import { writeFileSync } from "node:fs";
import { pixelWord, seeded } from "../packages/shared/dist/pixel.js";

const word = pixelWord("HOMELAB", { padX: 2, padY: 2, seed: 7 });
const pitch = 22;
const size = 20;
const THEMES = {
  claro: { file: "banner.svg", bg: [255, 255, 255], ink: [17, 19, 24] },
  escuro: { file: "banner-escuro.svg", bg: [13, 17, 23], ink: [240, 246, 252] },
};

for (const theme of Object.values(THEMES)) {
const rand = seeded(42);
const shade = (level) => {
  const t = 0.035 + level * 0.965;
  const [r, g, b] = theme.bg.map((c, i) => Math.round(c + (theme.ink[i] - c) * t));
  return `rgb(${r},${g},${b})`;
};

const W = word.cols * pitch;
const H = word.rows * pitch;



const rects = [];
for (const cell of word.cells) {
  const x = cell.col * pitch;
  const y = cell.row * pitch;
  if (cell.word) {
    // Cada pixel da palavra começa apagado e acende no seu tempo.
    const delay = (0.2 + cell.delay * 1.1).toFixed(2);
    rects.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${shade(0.03)}"/>`);
    rects.push(`<rect class="w" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${shade(cell.level)}"/>`);
  } else if (rand() < 0.14) {
    // Alguns pixels do fundo pulsam devagar, cada um no seu ritmo.
    const dur = (3 + rand() * 4).toFixed(1);
    const delay = (rand() * 5).toFixed(1);
    rects.push(`<rect class="f" style="animation-duration:${dur}s;animation-delay:-${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${shade(cell.level + 0.1)}"/>`);
  } else {
    rects.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${shade(cell.level)}"/>`);
  }
}
const cx = word.cursor.col * pitch;
const cy = word.cursor.row * pitch;
rects.push(`<rect class="c" x="${cx}" y="${cy}" width="${size}" height="${size}" rx="3.5" fill="#3B6EF5"/>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="HOMELAB escrito com pixels">
<style>
.w{opacity:0;animation:acende .5s ease-out forwards}
.f{animation:pulsa 5s ease-in-out infinite alternate}
.c{opacity:0;animation:pisca 1.1s steps(1) 1.6s infinite}
@keyframes acende{to{opacity:1}}
@keyframes pulsa{from{opacity:.35}to{opacity:1}}
@keyframes pisca{0%{opacity:1}50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.w,.c{animation:none;opacity:1}.f{animation:none}}
</style>
<rect width="100%" height="100%" fill="rgb(${theme.bg.join(",")})"/>
${rects.join("\n")}
</svg>
`;
writeFileSync(new URL(`../docs/${theme.file}`, import.meta.url), svg);
console.log(`docs/${theme.file}: ${W}×${H}, ${word.cells.length} pixels`);
}
