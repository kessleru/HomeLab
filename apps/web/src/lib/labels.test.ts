import { describe, expect, it } from "vitest";
import { isLessonProgressKey } from "./labels";

describe("isLessonProgressKey", () => {
  it("apaga só o progresso das lições", () => {
    expect(isLessonProgressKey("licao:o-que-e-ip")).toBe(true);
    expect(isLessonProgressKey("leitura:o-que-e-ip:pagina")).toBe(true);
    expect(isLessonProgressKey("caso:padaria:vistas")).toBe(true);
    expect(isLessonProgressKey("caso:padaria:pagina")).toBe(true);
  });
  it("mantém casos resolvidos, palpites e preferências", () => {
    expect(isLessonProgressKey("resolvido:padaria")).toBe(false);
    expect(isLessonProgressKey("palpite:padaria")).toBe(false);
    expect(isLessonProgressKey("modo")).toBe(false);
    expect(isLessonProgressKey("terminais")).toBe(false);
  });
});
