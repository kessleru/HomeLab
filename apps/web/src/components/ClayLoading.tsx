/**
 * Espera com os personagens de massinha: servidor, roteador e nuvem passando o pacote azul.
 * O movimento é todo em CSS (classes `clay-*` em styles.css); com "reduzir movimento" fica parado.
 */
const BICHOS = [
  { id: "servidor", pos: "clay-l" },
  { id: "roteador", pos: "clay-m" },
  { id: "nuvem", pos: "clay-r" },
] as const;

/** `hideLabel`: o texto fica só para leitor de tela, quando a tela já diz o que está acontecendo (ex.: subida do lab). */
export function ClayLoading({ label, hideLabel = false, className = "" }: { label: string; hideLabel?: boolean; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="clay-palco" aria-hidden="true">
        {BICHOS.map((b) => (
          <span key={b.id} className={`clay-bicho ${b.pos}`}>
            <img className="calmo" src={`/arte/loading/${b.id}-calmo.webp`} alt="" />
            <img className="feliz" src={`/arte/loading/${b.id}-feliz.webp`} alt="" />
          </span>
        ))}
        <span className="clay-bloco">
          <i>
            <img src="/arte/loading/bloco.webp" alt="" />
          </i>
        </span>
      </div>
      <span className={hideLabel ? "sr-only" : "text-[13px] text-muted"}>{label}</span>
    </div>
  );
}
