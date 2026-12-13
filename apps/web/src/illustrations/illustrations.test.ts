import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { loadCases } from "@homelab/shared/loader";
import { hasIllustration } from "./index";

describe("ilustrações", () => {
  it("todo caso aponta para um desenho que existe", async () => {
    const cases = await loadCases(fileURLToPath(new URL("../../../../cases", import.meta.url)));
    for (const c of cases) expect(hasIllustration(c.illustration ?? ""), `${c.id}: ${c.illustration}`).toBe(true);
  });
});
