/**
 * Ícone do app: um azulejo azul com brilho suave e uma pequena rede em branco
 * (três máquinas ligadas formando o telhado de uma casa: home + lab).
 * O mesmo desenho está em public/logo.svg (favicon).
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="logo-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5B8BFF" />
          <stop offset="0.55" stopColor="#3B6EF5" />
          <stop offset="1" stopColor="#2343C8" />
        </linearGradient>
        <linearGradient id="logo-shine" x1="32" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#logo-bg)" />
      <rect x="2" y="2" width="60" height="32" rx="18" fill="url(#logo-shine)" />
      <g stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M18 34 32 21l14 13" />
        <path d="M22 37v9h20v-9" opacity="0.55" />
      </g>
      <circle cx="32" cy="20" r="5" fill="#fff" />
      <circle cx="17" cy="34" r="4" fill="#fff" />
      <circle cx="47" cy="34" r="4" fill="#fff" />
      <circle cx="32" cy="20" r="2" fill="#2343C8" />
    </svg>
  );
}
