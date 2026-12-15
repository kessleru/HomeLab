import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import type { ZodType, ZodTypeDef } from "zod";
import { CaseSchema, type Case } from "./schema.js";
import { LessonSchema, SceneExampleSchema, type Lesson, type SceneExample } from "./lesson.js";
import { ChallengeSchema, type Challenge } from "./challenge.js";

export class CaseLoadError extends Error {
  constructor(
    public readonly file: string,
    public readonly issues: string[],
  ) {
    super(`Arquivo inválido: ${file}:\n- ${issues.join("\n- ")}`);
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

function parseWith<T>(schema: ZodType<T, ZodTypeDef, unknown>, source: string, file: string): T {
  let raw: unknown;
  try {
    raw = parse(source);
  } catch (err) {
    throw new CaseLoadError(file, [`YAML inválido: ${(err as Error).message}`]);
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new CaseLoadError(
      file,
      result.error.issues.map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`),
    );
  }
  return result.data;
}

async function yamlFiles(dir: string): Promise<string[]> {
  const files = await readdir(dir).catch(() => [] as string[]);
  return files.filter((f) => f.endsWith(".yaml") || f.endsWith(".yml")).sort();
}

export function parseLesson(source: string, file = "<texto>"): Lesson {
  return parseWith(LessonSchema, source, file);
}

/** Lê as lições de uma pasta (um arquivo por lição) e confere ids repetidos e pré-requisitos. */
export async function loadLessons(dir: string): Promise<Lesson[]> {
  const lessons: Lesson[] = [];
  for (const file of await yamlFiles(dir)) {
    const path = join(dir, file);
    lessons.push(parseLesson(await readFile(path, "utf8"), path));
  }
  const ids = new Set(lessons.map((l) => l.id));
  if (ids.size !== lessons.length) throw new CaseLoadError(dir, ["duas lições com o mesmo id"]);
  for (const l of lessons) {
    const missing = l.requires.filter((r) => !ids.has(r));
    if (missing.length) throw new CaseLoadError(`${dir}/${l.id}`, [`requires cita lição que não existe: ${missing.join(", ")}`]);
  }
  return lessons;
}

export interface LoadedSceneExample extends SceneExample {
  /** O YAML original, para a galeria mostrar ao lado da cena. */
  source: string;
}

/** Exemplos do motor de cenas: um arquivo por exemplo. */
export async function loadSceneExamples(dir: string): Promise<LoadedSceneExample[]> {
  const out: LoadedSceneExample[] = [];
  for (const file of await yamlFiles(dir)) {
    const path = join(dir, file);
    const source = await readFile(path, "utf8");
    out.push({ ...parseWith(SceneExampleSchema, source, path), source });
  }
  return out;
}

/** Confere se cada caso cita só lições que existem. */
export function checkCaseLessons(cases: Case[], lessons: Lesson[]): void {
  const ids = new Set(lessons.map((l) => l.id));
  for (const c of cases) {
    const missing = c.learn.filter((l) => !ids.has(l));
    if (missing.length) throw new CaseLoadError(c.id, [`learn cita lição que não existe: ${missing.join(", ")}`]);
  }
}

export function parseChallenge(source: string, file = "<texto>"): Challenge {
  return parseWith(ChallengeSchema, source, file);
}

/** Lê os desafios de uma pasta (um arquivo por desafio) e confere ids repetidos. */
export async function loadChallenges(dir: string): Promise<Challenge[]> {
  const list: Challenge[] = [];
  for (const file of await yamlFiles(dir)) {
    const path = join(dir, file);
    list.push(parseChallenge(await readFile(path, "utf8"), path));
  }
  const ids = new Set(list.map((c) => c.id));
  if (ids.size !== list.length) throw new CaseLoadError(dir, ["dois desafios com o mesmo id"]);
  return list;
}
