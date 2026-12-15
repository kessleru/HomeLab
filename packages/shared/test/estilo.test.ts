import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Barra as muletas que fazem texto parecer escrito por IA (regras em CLAUDE.md, "Como escrever").
 * Olha os casos, a interface, as mensagens do servidor e o README.
 */
const ROOT = join(__dirname, "../../..");
const TARGETS = ["cases", "lessons", "challenges", "packages/shared/src/commands.ts", "apps/web/src", "apps/server/src", "README.md"];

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
  [/\bneste? (lição|seção|caso|capítulo),? (você )?(vai|vamos|iremos)\b/i, "texto sobre o texto; diga a coisa"],
  [/\bvamos (explorar|entender|ver juntos|aprender)\b/i, "anúncio em vez de conteúdo"],
  [/\bnão é (só|apenas)?\s*[^.,]{1,40}\. É\b/, "fórmula \"não é X. É Y\""],
  [/\b(seamless|alavancar|potencializar|ecossistema robusto|de ponta)\b/i, "palavra de marketing"],
  [/\bem outras palavras\b/i, "repetição anunciada; diga uma vez"],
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

  it("não repete a mesma frase em lugares diferentes", () => {
    // Frase longa idêntica em dois lugares quase sempre é texto colado sem revisão.
    const seen = new Map<string, string>();
    const repeated: string[] = [];
    for (const file of all.filter((f) => /\.ya?ml$/.test(f))) {
      const text = readFileSync(file, "utf8").replace(/^\s*(run|cmd|url|id|node):.*$/gm, "");
      for (const sentence of text.split(/(?<=[.!?])\s+/)) {
        const s = sentence.replace(/\s+/g, " ").replace(/^[-\s|>]+/, "").trim();
        if (s.split(" ").length < 9 || /[$`{}=]/.test(s)) continue;
        const where = relative(ROOT, file);
        const prev = seen.get(s);
        if (prev && prev !== where) repeated.push(`"${s.slice(0, 80)}..." em ${prev} e ${where}`);
        else seen.set(s, where);
      }
    }
    expect(repeated, repeated.join("\n")).toEqual([]);
  });

  it("lições têm frases de tamanho legível (média até 22 palavras, nenhuma acima de 45)", async () => {
    const { loadLessons } = await import("../src/loader.js");
    const lessons = await loadLessons(join(ROOT, "lessons"));
    const problems: string[] = [];
    for (const l of lessons) {
      const text = l.pages
        .flatMap((p) => p.blocks.flatMap((b) => (b.type === "text" || b.type === "note" ? [b.md] : [])))
        .join("\n")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`[^`]*`/g, "X");
      const sentences = text
        .split(/(?<=[.!?:])\s+|\n\s*\n|\n\s*[-\d]+[.)]?\s/)
        .map((s) => s.trim())
        .filter((s) => s.split(/\s+/).length >= 3);
      const counts = sentences.map((s) => s.split(/\s+/).length);
      const mean = counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length);
      if (mean > 22) problems.push(`${l.id}: média de ${mean.toFixed(1)} palavras por frase`);
      sentences.forEach((s, i) => {
        if (counts[i]! > 45) problems.push(`${l.id}: frase com ${counts[i]} palavras: "${s.slice(0, 70)}..."`);
      });
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });
});
