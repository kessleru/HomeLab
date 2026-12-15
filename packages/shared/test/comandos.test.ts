import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadChallenges } from "../src/loader.js";
import { COMMAND_DOCS, chipFlags, commandDoc } from "../src/commands.js";

const dir = fileURLToPath(new URL("../../../challenges", import.meta.url));

describe("dicionário de comandos", () => {
  it("todo chip de desafio abre uma explicação", async () => {
    const missing = (await loadChallenges(dir)).flatMap((c) => c.commands.filter((k) => !commandDoc(k)).map((k) => `${c.id}: ${k}`));
    expect(missing).toEqual([]);
  });

  it("cada nome aparece uma vez", () => {
    const names = COMMAND_DOCS.flatMap((d) => [d.key, ...(d.aliases ?? [])]);
    expect(names.length).toBe(new Set(names).size);
  });

  it("acha a entrada e as opções do chip", () => {
    expect(commandDoc("ls -lt")?.key).toBe("ls");
    expect(chipFlags("ls -lt", commandDoc("ls -lt")!)).toEqual(["-l", "-t"]);
    expect(commandDoc("echo $PATH")?.key).toBe("PATH");
    expect(chipFlags("find -perm -4000", commandDoc("find -perm")!)).toEqual(["-perm 600", "-perm -4000"]);
  });
});
