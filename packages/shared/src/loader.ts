import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { CaseSchema, type Case } from "./schema.js";

export class CaseLoadError extends Error {
  constructor(
    public readonly file: string,
    public readonly issues: string[],
  ) {
    super(`Caso inválido em ${file}:\n- ${issues.join("\n- ")}`);
    this.name = "CaseLoadError";
  }
}

export function parseCase(source: string, file = "<texto>"): Case {
  let raw: unknown;
  try {
    raw = parse(source);
  } catch (err) {
    throw new CaseLoadError(file, [`YAML inválido: ${(err as Error).message}`]);
  }
  const result = CaseSchema.safeParse(raw);
  if (!result.success) {
    throw new CaseLoadError(
      file,
      result.error.issues.map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`),
    );
  }
  return result.data;
}

/** Lê todos os .yaml de uma pasta. Para no primeiro caso inválido, com a lista de problemas. */
export async function loadCases(dir: string): Promise<Case[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".yaml") || f.endsWith(".yml")).sort();
  const cases: Case[] = [];
  for (const file of files) {
    const path = join(dir, file);
    cases.push(parseCase(await readFile(path, "utf8"), path));
  }
  const ids = new Set<string>();
  for (const c of cases) {
    if (ids.has(c.id)) throw new CaseLoadError(dir, [`dois casos com o id "${c.id}"`]);
    ids.add(c.id);
  }
  return cases;
}
