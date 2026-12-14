// Lista todos os textos para quem aprende (casos, lições e cenas) como JSON: arquivo, caminho e texto.
// Uso: node scripts/textos.mjs > textos.json   (o revisor em scripts/revisar-frases.py lê isso)
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const SKIP = new Set(["id", "cmd", "run", "node", "network", "ip", "subnet", "kind", "url", "illustration", "level", "area", "layer", "from", "to", "stopsAt", "tone", "on", "host", "user", "out", "widget", "type", "image", "learn", "requires", "path", "label", "sub", "head", "rows", "expect"]);
const out = [];
function walk(file, v, path, key) {
  if (typeof v === "string") {
    if (!SKIP.has(key) && /[a-zà-ú]{3}/i.test(v)) out.push({ file, path, text: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(file, x, `${path}[${i}]`, key));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(file, x, `${path}.${k}`, k);
}
for (const dir of ["cases", "lessons", "docs/cenas"]) {
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".yaml")).sort()) {
    walk(join(dir, f), parse(readFileSync(join(dir, f), "utf8")), "", "");
  }
}
process.stdout.write(JSON.stringify(out));
