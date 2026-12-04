import { describe, expect, it } from "vitest";
import { centsToInput, formatBRL, parseMoneyInput } from "@/lib/domain/money";
import { currentMonth, dayHeading, isIsoDate, monthLabel, monthRange, shiftMonth, todayIn } from "@/lib/domain/month";

describe("parseMoneyInput", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,56", 123456],
    ["R$ 50", 5000],
    ["R$1.000", 100000],
    ["12,5", 1250],
    ["12.50", 1250],
    ["12.5", 1250],
    ["0,01", 1],
    ["1.234.567,89", 123456789],
    ["1,", 100],
    ["1.000", 100000],
    [" 7 ", 700],
  ])("%s → %i centavos", (input, cents) => {
    expect(parseMoneyInput(input)).toBe(cents);
  });

  it.each([[""], ["abc"], ["1,2,3"], ["12,345"], ["1.23.4"], ["--5"], ["12.345.6"], ["1e5"]])(
    "recusa %s",
    (input) => {
      expect(parseMoneyInput(input)).toBeNull();
    },
  );

  it("aceita negativo só quando permitido", () => {
    expect(parseMoneyInput("-150,00")).toBeNull();
    expect(parseMoneyInput("-150,00", { allowNegative: true })).toBe(-15000);
    expect(parseMoneyInput("-R$ 10", { allowNegative: true })).toBe(-1000);
  });

  it("não perde centavos com ponto flutuante", () => {
    expect(parseMoneyInput("0,29")).toBe(29);
    expect(parseMoneyInput("1.005,57")).toBe(100557);
    expect(parseMoneyInput("4,35")).toBe(435);
  });

  it("respeita o limite de R$ 1 bilhão", () => {
    expect(parseMoneyInput("1.000.000.000,00")).toBe(100_000_000_000);
    expect(parseMoneyInput("1.000.000.000,01")).toBeNull();
  });
});

describe("formatação", () => {
  it("formata em reais", () => {
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
    expect(formatBRL(-5000)).toBe("-R$ 50,00");
    expect(formatBRL(0)).toBe("R$ 0,00");
  });
  it("volta para o formato do campo", () => {
    expect(centsToInput(123456)).toBe("1.234,56");
    expect(centsToInput(5)).toBe("0,05");
    expect(centsToInput(-100000)).toBe("-1.000,00");
    expect(parseMoneyInput(centsToInput(98765432))).toBe(98765432);
  });
});

describe("meses e datas", () => {
  it("usa o dia do fuso do usuário", () => {
    const late = new Date("2026-12-01T02:30:00Z"); // 30/11 23:30 em São Paulo
    expect(todayIn("America/Sao_Paulo", late)).toBe("2026-11-30");
    expect(currentMonth("America/Sao_Paulo", late)).toBe("2026-11");
    expect(todayIn("UTC", late)).toBe("2026-12-01");
  });
  it("anda entre meses e anos", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-03", -15)).toBe("2024-12");
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2027-01-01" });
  });
  it("valida datas reais", () => {
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-13-01")).toBe(false);
  });
  it("escreve rótulos em português", () => {
    expect(monthLabel("2026-03")).toBe("março de 2026");
    expect(dayHeading("2026-12-04")).toBe("sexta, 4 de dezembro");
  });
});

import { summarize } from "@/lib/domain/finance";

describe("resumo do mês", () => {
  it("separa pago de previsto e ignora transferências", () => {
    const s = summarize([
      { kind: "income", status: "paid", amount_cents: 500000, category_id: "sal" },
      { kind: "income", status: "pending", amount_cents: 20000, category_id: "extra" },
      { kind: "expense", status: "paid", amount_cents: 30000, category_id: "mercado" },
      { kind: "expense", status: "paid", amount_cents: 12000, category_id: "mercado" },
      { kind: "expense", status: "paid", amount_cents: 50000, category_id: "moradia" },
      { kind: "expense", status: "pending", amount_cents: 9000, category_id: "moradia" },
      { kind: "transfer", status: "paid", amount_cents: 99999, category_id: null },
    ]);
    expect(s.incomeCents).toBe(500000);
    expect(s.pendingIncomeCents).toBe(20000);
    expect(s.expenseCents).toBe(92000);
    expect(s.pendingExpenseCents).toBe(9000);
    expect(s.byCategory).toEqual([
      { categoryId: "moradia", expenseCents: 50000 },
      { categoryId: "mercado", expenseCents: 42000 },
    ]);
  });
});

import { budgetStatus, monthlySeries } from "@/lib/domain/finance";

describe("orçamento", () => {
  it("classifica pelo percentual usado", () => {
    expect(budgetStatus(50000, 100000)).toMatchObject({ percent: 50, level: "ok", remainingCents: 50000 });
    expect(budgetStatus(80000, 100000).level).toBe("warning");
    expect(budgetStatus(100000, 100000).level).toBe("warning");
    expect(budgetStatus(100001, 100000)).toMatchObject({ level: "over", remainingCents: -1 });
  });
});

describe("série mensal", () => {
  it("soma só pagos, ignora transferências e meses fora da janela", () => {
    const s = monthlySeries(["2026-11", "2026-12"], [
      { kind: "income", status: "paid", amount_cents: 1000, occurred_on: "2026-11-05" },
      { kind: "expense", status: "paid", amount_cents: 300, occurred_on: "2026-12-01" },
      { kind: "expense", status: "pending", amount_cents: 999, occurred_on: "2026-12-02" },
      { kind: "transfer", status: "paid", amount_cents: 777, occurred_on: "2026-12-03" },
      { kind: "income", status: "paid", amount_cents: 5, occurred_on: "2026-10-31" },
    ]);
    expect(s).toEqual([
      { month: "2026-11", incomeCents: 1000, expenseCents: 0 },
      { month: "2026-12", incomeCents: 0, expenseCents: 300 },
    ]);
  });
});
