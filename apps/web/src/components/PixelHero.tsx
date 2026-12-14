import { useEffect, useRef } from "react";
import { pixelWord, seeded, type PixelWord } from "@homelab/shared";

const TEXT = "HOMELAB";
const WORD_COLS = TEXT.length * 6 - 1;
const PAD_Y = 2;
const INK = [17, 19, 24]; // --color-ink
const SIGNAL = "#3B6EF5";
const ENTER_MS = 1500;

function shade(level: number): string {
  // Nível 0 é quase branco (a malha mal aparece) e nível 1 é quase preto.
  const t = 0.04 + level * 0.96;
  const c = INK.map((v) => Math.round(255 + (v - 255) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Monta a malha na largura do container, com a palavra no meio e pouca borda em volta. */
function layout(width: number): { word: PixelWord; pitch: number } {
  const padX = 2;
  const cols = WORD_COLS + padX * 2 + 2;
  const pitch = Math.max(8, Math.floor(width / cols));
  return { word: pixelWord(TEXT, { padX, padY: PAD_Y }), pitch };
}

/**
 * Malha de pixels na largura do container. A palavra HOMELAB acende da esquerda para a direita,
 * depois alguns pixels do fundo pulsam devagar e o cursor azul pisca como num terminal.
 * Quem pediu menos movimento no sistema vê só o desenho final.
 */
export function PixelHero({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let frame = 0;
    const start = performance.now();
    let state = layout(wrap.clientWidth);
    let anim = makeAnim(state.word);

    function makeAnim(word: PixelWord) {
      const rand = seeded(42);
      return word.cells.map((c) => ({
        phase: rand() * Math.PI * 2,
        speed: 0.35 + rand() * 0.8,
        flicker: !c.word && rand() < 0.14,
      }));
    }

    const resize = () => {
      state = layout(wrap.clientWidth);
      anim = makeAnim(state.word);
      const { word, pitch } = state;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = word.cols * pitch * dpr;
      canvas.height = word.rows * pitch * dpr;
      canvas.style.width = `${word.cols * pitch}px`;
      canvas.style.height = `${word.rows * pitch}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const { word, pitch } = state;
      const t = reduced ? Number.POSITIVE_INFINITY : now - start;
      const enter = Math.min(1, t / ENTER_MS);
      const gap = Math.max(2, Math.round(pitch * 0.1));
      const size = pitch - gap;
      const r = Math.max(2, pitch * 0.14);
      ctx.clearRect(0, 0, word.cols * pitch, word.rows * pitch);
      word.cells.forEach((cell, i) => {
        let level = cell.level;
        if (cell.word) {
          const local = Math.min(1, Math.max(0, (enter - cell.delay * 0.75) / 0.25));
          level = reduced ? cell.level : cell.level * local;
        } else if (anim[i]!.flicker && !reduced) {
          level = cell.level + 0.12 * (0.5 + 0.5 * Math.sin(anim[i]!.phase + (t / 1000) * anim[i]!.speed));
        }
        ctx.fillStyle = shade(level);
        ctx.beginPath();
        ctx.roundRect(cell.col * pitch, cell.row * pitch, size, size, r);
        ctx.fill();
      });
      if (reduced || (enter >= 1 && Math.floor(t / 560) % 2 === 0)) {
        ctx.fillStyle = SIGNAL;
        ctx.beginPath();
        ctx.roundRect(word.cursor.col * pitch, word.cursor.row * pitch, size, size, r);
        ctx.fill();
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0);
    });
    ro.observe(wrap);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={wrapRef} className={className}>
      <canvas ref={canvasRef} role="img" aria-label="HOMELAB escrito com pixels" className="mx-auto block" />
    </div>
  );
}
