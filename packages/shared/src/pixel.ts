/**
 * Palavra em malha de pixels, usada no hero do app e no banner do README.
 * Cada letra é desenhada à mão numa grade de 5 × 7. A intensidade de cada célula vem de um gerador
 * com semente fixa, então o desenho fica "imperfeito" do mesmo jeito em todo lugar.
 */

const GLYPHS: Record<string, string[]> = {
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

export interface PixelCell {
  col: number;
  row: number;
  /** 0 a 1. As células da palavra ficam perto de 1; o fundo fica entre 0 e 0,25. */
  level: number;
  /** A célula faz parte da letra. */
  word: boolean;
  /** Atraso (0 a 1) para a célula aparecer na animação de entrada. */
  delay: number;
}

export interface PixelWord {
  cols: number;
  rows: number;
  cells: PixelCell[];
  /** Posição da célula do cursor, logo depois da última letra. */
  cursor: { col: number; row: number };
}

/** Gerador pseudoaleatório com semente (mulberry32): mesmo desenho a cada execução. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pixelWord(text: string, opts: { padX?: number; padY?: number; seed?: number } = {}): PixelWord {
  const padX = opts.padX ?? 6;
  const padY = opts.padY ?? 3;
  const rand = seeded(opts.seed ?? 7);
  const letters = text.toUpperCase().split("");
  const wordCols = letters.length * 5 + (letters.length - 1);
  const cols = wordCols + padX * 2 + 2; // +2 para caber o cursor depois da palavra
  const rows = 7 + padY * 2;

  const ink = new Set<string>();
  letters.forEach((ch, i) => {
    const glyph = GLYPHS[ch] ?? GLYPHS[" "]!;
    glyph.forEach((line, r) => {
      [...line].forEach((px, c) => {
        if (px === "#") ink.add(`${padX + i * 6 + c},${padY + r}`);
      });
    });
  });

  const near = (c: number, r: number) =>
    [-1, 0, 1].some((dc) => [-1, 0, 1].some((dr) => (dc || dr) && ink.has(`${c + dc},${r + dr}`)));

  const cells: PixelCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const word = ink.has(`${c},${r}`);
      let level: number;
      if (word) {
        // Quase tudo forte, com alguns pixels mais fracos para a letra não ficar certinha demais.
        level = rand() < 0.08 ? 0.62 + rand() * 0.16 : 0.88 + rand() * 0.12;
      } else if (near(c, r)) {
        // Vizinhos da letra às vezes "vazam" um pouco de tinta.
        level = rand() < 0.22 ? 0.12 + rand() * 0.14 : rand() * 0.05;
      } else {
        level = rand() < 0.06 ? 0.07 + rand() * 0.1 : rand() * 0.04;
      }
      // A palavra emerge da esquerda para a direita, com um pouco de bagunça no caminho.
      const delay = Math.min(1, (c / cols) * 0.7 + rand() * 0.3);
      cells.push({ col: c, row: r, level, word, delay });
    }
  }
  return { cols, rows, cells, cursor: { col: padX + wordCols + 1, row: padY + 6 } };
}
