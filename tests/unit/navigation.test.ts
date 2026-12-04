import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/domain/navigation";

describe("safeNextPath", () => {
  it("aceita caminhos internos", () => {
    expect(safeNextPath("/configuracoes")).toBe("/configuracoes");
    expect(safeNextPath("/inicio?aviso=x#topo")).toBe("/inicio?aviso=x#topo");
  });

  it.each([
    ["https://golpe.com"],
    ["//golpe.com"],
    ["/\\golpe.com"],
    ["javascript:alert(1)"],
    ["/\tfoo"],
    [""],
    [null],
    [undefined],
    [42],
  ])("bloqueia %s", (value) => {
    expect(safeNextPath(value)).toBe("/inicio");
  });

  it("usa o fallback pedido", () => {
    expect(safeNextPath("//x", "/onboarding")).toBe("/onboarding");
  });
});
