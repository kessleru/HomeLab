import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadCases } from "@homelab/shared/loader";
import { hasIllustration } from "./index";

describe("ilustrações", () => {
  it("todo caso aponta para um desenho que existe", async () => {
    const cases = await loadCases(fileURLToPath(new URL("../../../../cases", import.meta.url)));
    for (const c of cases) expect(hasIllustration(c.illustration ?? ""), `${c.id}: ${c.illustration}`).toBe(true);
  });

  it("todo caso tem foto da cena, com texto alternativo", async () => {
    const cases = await loadCases(fileURLToPath(new URL("../../../../cases", import.meta.url)));
    for (const c of cases) {
      expect(c.photo?.alt, `${c.id}: falta photo.alt no YAML`).toBeTruthy();
      const file = fileURLToPath(new URL(`../../public/casos/${c.id}.webp`, import.meta.url));
      expect(existsSync(file), `${c.id}: falta apps/web/public/casos/${c.id}.webp`).toBe(true);
    }
  });
});
