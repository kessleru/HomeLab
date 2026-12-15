import { Fragment, type ReactNode } from "react";
import { pasteToTerminal, usePasteTarget } from "./terminalBus";

/**
 * Markdown pequeno e seguro (nada de HTML cru): parágrafos, listas "- " e "1. ", bloco ``` de código,
 * `código`, **negrito**, *itálico* e [texto](https://...). É o que as lições e os casos usam.
 */
/** Bloco de código com "Colar" quando há um terminal aberto: escreve tudo nele, e a última linha espera o Enter. */
function CodeBlock({ text }: { text: string }) {
  const target = usePasteTarget();
  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-xl bg-[#111318] px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#E6E8EC]">
        {text}
      </pre>
      {target && (
        <button
          type="button"
          onClick={() => pasteToTerminal(text)}
          className="absolute right-2 top-2 rounded px-1.5 py-0.5 font-sans text-[11px] text-white/60 opacity-0 ring-1 ring-white/15 transition-opacity hover:text-white focus:opacity-100 group-hover:opacity-100"
          title={`Escrever no terminal de ${target}. A última linha espera você apertar Enter.`}
        >
          Colar
        </button>
      )}
    </div>
  );
}

export function Md({ text, className = "" }: { text: string; className?: string }) {
  const chunks = splitBlocks(text.trim());
  return (
    <div className={`space-y-3 ${className}`}>
      {chunks.map((chunk, i) => {
        if (chunk.kind === "code") return <CodeBlock key={i} text={chunk.text} />;
        const lines = chunk.text.split("\n");
        if (lines.every((l) => /^\s*- /.test(l))) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-muted">
              {lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.replace(/^\s*- /, "")} />
                </li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\s*\d+\. /.test(l))) {
          return (
            <ol key={i} className="list-decimal space-y-1.5 pl-5 marker:text-muted">
              {lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.replace(/^\s*\d+\. /, "")} />
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={i}>
            <Inline text={lines.join(" ")} />
          </p>
        );
      })}
    </div>
  );
}

type Chunk = { kind: "text" | "code"; text: string };

function splitBlocks(text: string): Chunk[] {
  const out: Chunk[] = [];
  const parts = text.split(/^```[a-z]*\n?/m);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      out.push({ kind: "code", text: part.replace(/\n$/, "") });
      return;
    }
    for (const p of part.split(/\n\s*\n/)) if (p.trim()) out.push({ kind: "text", text: p.trim() });
  });
  return out;
}

const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

export function Inline({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        if (p.startsWith("`")) {
          return (
            <code key={i} className="rounded-md bg-bench px-1.5 py-0.5 font-mono text-[0.88em] text-ink ring-1 ring-line">
              {p.slice(1, -1)}
            </code>
          );
        }
        if (p.startsWith("**")) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
        // Itálico com um asterisco: a palavra em inglês de onde vem a sigla (*brief*, *quiet*).
        if (p.startsWith("*")) return <em key={i}>{p.slice(1, -1)}</em>;
        const m = p.match(/^\[([^\]]+)\]\((.+)\)$/);
        return m ? (
          <a key={i} href={m[2]} target="_blank" rel="noreferrer" className="text-signal underline-offset-2 hover:underline">
            {m[1]}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        );
      })}
    </>
  );
}

export function joinNodes(nodes: ReactNode[], sep: ReactNode): ReactNode[] {
  return nodes.flatMap((n, i) => (i === 0 ? [n] : [sep, n]));
}
