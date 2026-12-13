import type { LucideIcon } from "lucide-react";

/** Escolha entre poucas opções (modo, filtros, onde ficam os terminais). Mesmo visual em todo o app. */
export function Segmented({
  label,
  value,
  options,
  onChange,
  showLabel = false,
}: {
  label: string;
  value: string;
  options: Array<[string, string] | [string, string, LucideIcon]>;
  onChange: (v: string) => void;
  showLabel?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      {showLabel && <span className="text-[13px] text-muted">{label}</span>}
      <div className="flex h-9 items-center rounded-full bg-bench p-1 ring-1 ring-line" role="group" aria-label={label}>
        {options.map(([v, name, Icon]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] transition-[background-color,color,box-shadow] duration-150 ${
              value === v ? "bg-paper font-medium text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink"
            }`}
          >
            {Icon && <Icon className="size-3.5" aria-hidden="true" />}
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Tag({ children, tone }: { children: React.ReactNode; tone?: "signal" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] leading-snug ${
        tone === "signal" ? "bg-signal/8 text-signal ring-1 ring-signal/20" : "bg-bench text-muted ring-1 ring-line"
      }`}
    >
      {children}
    </span>
  );
}
