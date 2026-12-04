import { describe, expect, it } from "vitest";
import { firstName, greetingFor, hourIn, isValidTimezone, longDate, otherTimezones } from "@/lib/domain/time";

// 2026-12-03 23:45 em São Paulo = 2026-12-04 02:45 UTC
const late = new Date("2026-12-04T02:45:00Z");

describe("fuso horário", () => {
  it("calcula a hora no fuso do usuário, não do servidor", () => {
    expect(hourIn(late, "America/Sao_Paulo")).toBe(23);
    expect(hourIn(late, "UTC")).toBe(2);
    expect(hourIn(late, "America/Manaus")).toBe(22);
  });

  it("escolhe a saudação pela hora local", () => {
    expect(greetingFor(late, "America/Sao_Paulo")).toBe("Boa noite");
    expect(greetingFor(new Date("2026-12-03T12:00:00Z"), "America/Sao_Paulo")).toBe("Bom dia");
    expect(greetingFor(new Date("2026-12-03T18:00:00Z"), "America/Sao_Paulo")).toBe("Boa tarde");
  });

  it("escreve a data por extenso no dia local", () => {
    expect(longDate(late, "America/Sao_Paulo")).toBe("quinta-feira, 3 de dezembro de 2026");
    expect(longDate(late, "UTC")).toBe("sexta-feira, 4 de dezembro de 2026");
  });

  it("valida fusos", () => {
    expect(isValidTimezone("America/Sao_Paulo")).toBe(true);
    expect(isValidTimezone("Lua/Base_Alfa")).toBe(false);
    expect(otherTimezones()).not.toContain("America/Sao_Paulo");
  });
});

describe("firstName", () => {
  it("pega o primeiro nome", () => {
    expect(firstName("  Ana Souza ")).toBe("Ana");
    expect(firstName("")).toBe("");
  });
});
