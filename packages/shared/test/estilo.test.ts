import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Barra as muletas que fazem texto parecer escrito por IA (regras em CLAUDE.md, "Como escrever").
 * Olha os casos, a interface, as mensagens do servidor e o README.
 */
const ROOT = join(__dirname, "../../..");
const TARGETS = ["cases", "apps/web/src", "apps/server/src", "README.md"];

const BANNED: [RegExp, string][] = [
  [/—/, "travessão: troque por vírgula, ponto, dois-pontos ou parênteses"],
  [/é importante (destacar|notar|lembrar|ressaltar|frisar)/i, "diga o fato direto"],
  [/vale (ressaltar|destacar|lembrar|a pena|notar)/i, "diga o fato direto"],
  [/\bpor fim\b/i, "fecho de redação; termine quando acabar a informação"],
  [/o segredo (está|é)\b/i, "frase de efeito"],
  [/faz toda a diferença/i, "frase de efeito"],
  [/a boa notícia é/i, "frase de efeito"],
  [/não (é|se trata de) (apenas|só)\b/i, "\"não é só X, é Y\""],
  [/\bnão apenas\b/i, "\"não apenas X, mas Y\""],
  [/\b(crucial|cruciais|primordial|robust[oa]s?)\b/i, "adjetivo inflado"],
  [/\bfundamenta(l|is)\b/i, "adjetivo inflado"],
  [/\bmergulh/i, "\"mergulhar no tema\""],
  [/\bjornada\b/i, "palavra de marketing"],
  [/\bpoderos[oa]s?\b/i, "palavra de marketing"],
  [/\bdesbloque/i, "palavra de marketing"],
  [/\b(em suma|em resumo|em conclusão)\b/i, "resumo no fim"],
  [/no mundo (de hoje|atual)|na era digital|cada vez mais (dinâmico|conectado)/i, "abertura genérica"],
  [/desempenha um papel/i, "frase pronta"],
  [/^\s*além disso,/im, "conectivo de esteira no começo da frase"],
  [/\b(ademais|outrossim|por conseguinte)\b/i, "conectivo formal demais"],
];

function files(path: string): string[] {
  const full = join(ROOT, path);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full, { withFileTypes: true }).flatMap((e) => {
    const child = join(path, e.name);
    if (e.isDirectory()) return files(child);
    return /\.(ya?ml|tsx?|md)$/.test(e.name) ? [join(ROOT, child)] : [];
  });
}

describe("estilo dos textos", () => {
  const all = TARGETS.flatMap(files).filter((f) => !f.includes("node_modules"));

  it("encontra os arquivos", () => {
    expect(all.length).toBeGreaterThan(10);
  });

  it("não usa as muletas de texto de IA", () => {
    const problems: string[] = [];
    for (const file of all) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        for (const [re, why] of BANNED) {
          const m = line.match(re);
          if (m) problems.push(`${relative(ROOT, file)}:${i + 1} "${m[0]}" (${why})`);
        }
      });
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });
});
