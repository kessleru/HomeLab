import { useEffect, useState, type ReactNode } from "react";
import { api } from "../api";
import { Logo } from "./Logo";

type Section = "casos" | "aprender";

const NAV: { id: Section; label: string; href: string }[] = [
  { id: "casos", label: "Casos", href: "#/" },
  { id: "aprender", label: "Aprender", href: "#/aprender" },
];

/**
 * Moldura das telas de navegação: barra lateral cinza e o conteúdo num painel branco por cima.
 * O lab e as lições ficam de fora, porque precisam da tela inteira.
 */
export function Shell({ active, children }: { active: Section; children: ReactNode }) {
  const dockerOk = useDockerOk();
  return (
    <div className="flex h-full gap-2 bg-frame p-2">
      <nav aria-label="Principal" className="flex w-[216px] shrink-0 flex-col gap-1 px-3 py-4">
        <a href="#/" className="mb-5 flex items-center gap-2.5 rounded-lg px-2 py-1 text-ink">
          <Logo size={28} />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">HomeLab</span>
        </a>
        {NAV.map((n) => (
          <a
            key={n.id}
            href={n.href}
            aria-current={active === n.id ? "page" : undefined}
            className={`rounded-[10px] px-2.5 py-2 text-[14px] transition-colors ${
              active === n.id ? "bg-paper font-medium text-ink shadow-[0_1px_2px_rgba(17,19,24,.06)]" : "text-[#4B5160] hover:bg-paper/60 hover:text-ink"
            }`}
          >
            {n.label}
          </a>
        ))}
        <span className="flex-1" />
        {dockerOk && (
          <span className="flex items-center gap-2 px-2.5 py-2 text-[13px] text-[#4B5160]">
            <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
            Docker rodando
          </span>
        )}
      </nav>
      <div className="min-w-0 flex-1 overflow-y-auto rounded-[18px] bg-paper ring-1 ring-line">{children}</div>
    </div>
  );
}

/** Quando o Docker cai, quem avisa é a faixa do topo (com o comando para resolver); aqui só aparece o "rodando". */
function useDockerOk(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () => api.health().then((h) => alive && setOk(h.ok)).catch(() => alive && setOk(false));
    void load();
    const t = setInterval(load, 15_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return ok;
}
