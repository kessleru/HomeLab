import type { Area } from "@homelab/shared";

/** Ícone de massinha da área (apps/web/public/arte), num quadrado branco como ícone de aplicativo. */
export function AreaIcon({ area, size = 40, className = "" }: { area: Area; size?: number; className?: string }) {
  return (
    <img
      src={`/arte/area-${area}.webp`}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 bg-paper ring-1 ring-[#E9EBEF] ${className}`}
      style={{ borderRadius: Math.round(size * 0.28) }}
    />
  );
}
