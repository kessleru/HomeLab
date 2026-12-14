/**
 * Logo do HomeLab: uma casa desenhada na mesma malha de pontos da palavra HOMELAB, com a porta em azul.
 * Grade 5 × 5; os pontos fora da casa ficam pequenos e claros para a malha continuar visível.
 */
const HOUSE = new Set(["0,2", "1,1", "1,2", "1,3", "2,0", "2,1", "2,2", "2,3", "2,4", "3,0", "3,1", "3,3", "3,4", "4,0", "4,1", "4,3", "4,4"]);
const DOOR = "4,2";

export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  const dots = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const key = `${r},${c}`;
      const cx = 5 + 10 * c;
      const cy = 5 + 10 * r;
      if (key === DOOR) dots.push(<circle key={key} cx={cx} cy={cy} r={3.8} fill="#3B6EF5" />);
      else if (HOUSE.has(key)) dots.push(<circle key={key} cx={cx} cy={cy} r={3.6} fill="#111318" />);
      else dots.push(<circle key={key} cx={cx} cy={cy} r={1.5} fill="#C3C8D1" />);
    }
  }
  return (
    <svg viewBox="0 0 50 50" width={size} height={size} className={className} aria-hidden="true">
      {dots}
    </svg>
  );
}
