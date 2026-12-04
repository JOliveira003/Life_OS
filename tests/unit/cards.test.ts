import { describe, expect, it } from "vitest";
import { cardCycle, dueDateFor, summarizeCard } from "@/lib/domain/cards";

describe("ciclo da fatura", () => {
  it("antes do fechamento: fatura aberta fecha neste mês", () => {
    // fecha dia 10, vence dia 17; hoje 04/12
    expect(cardCycle("2026-12-04", 10, 17)).toEqual({
      lastClosing: "2026-11-10",
      nextClosing: "2026-12-10",
      previousClosing: "2026-10-10",
      closedDue: "2026-11-17",
      openDue: "2026-12-17",
    });
  });

  it("no dia do fechamento ou depois: a fatura deste mês já fechou", () => {
    const c = cardCycle("2026-12-10", 10, 17);
    expect(c.lastClosing).toBe("2026-12-10");
    expect(c.nextClosing).toBe("2027-01-10");
    expect(c.closedDue).toBe("2026-12-17");
  });

  it("vencimento antes do fechamento cai no mês seguinte", () => {
    // fecha dia 28, vence dia 5
    expect(dueDateFor("2026-12-28", 28, 5)).toBe("2027-01-05");
    expect(cardCycle("2026-12-04", 28, 5).openDue).toBe("2027-01-05");
  });

  it("dia 31 vira o último dia em meses curtos", () => {
    const c = cardCycle("2027-02-10", 31, 10);
    expect(c.nextClosing).toBe("2027-02-28");
    expect(c.lastClosing).toBe("2027-01-31");
  });
});

const card = "card";
const bank = "bank";
const move = (kind: "income" | "expense" | "transfer", amount_cents: number, occurred_on: string, extra: Partial<{ account_id: string; to_account_id: string | null; status: "paid" | "pending" }> = {}) => ({
  kind,
  amount_cents,
  occurred_on,
  status: "paid" as const,
  account_id: card,
  to_account_id: null,
  ...extra,
});

describe("resumo do cartão", () => {
  it("separa fatura fechada (a pagar) da fatura aberta, com limite disponível", () => {
    // fecha dia 10, vence dia 17; hoje 12/12 (fatura de dezembro fechou dia 10)
    const moves = [
      move("expense", 30000, "2026-11-15"), // fatura fechada em 10/12
      move("expense", 20000, "2026-12-09"), // fatura fechada em 10/12 (antes do fechamento)
      move("expense", 8000, "2026-12-10"), // no dia do fechamento → fatura aberta
      move("expense", 5000, "2026-12-11"), // fatura aberta
    ];
    const s = summarizeCard({ cardId: card, balanceCents: -63000, limitCents: 200000, closingDay: 10, dueDay: 17, moves, today: "2026-12-12" });
    expect(s.owedCents).toBe(63000);
    expect(s.availableCents).toBe(137000);
    expect(s.usedPercent).toBe(32);
    expect(s.openInvoiceCents).toBe(13000);
    expect(s.closedInvoice).toEqual({ amountCents: 50000, dueDate: "2026-12-17", paid: false, overdue: false });
  });

  it("reconhece a fatura fechada como paga após a transferência", () => {
    const moves = [
      move("expense", 50000, "2026-12-01"),
      move("transfer", 50000, "2026-12-15", { account_id: bank, to_account_id: card }),
    ];
    const s = summarizeCard({ cardId: card, balanceCents: 0, limitCents: null, closingDay: 10, dueDay: 17, moves, today: "2026-12-16" });
    expect(s.closedInvoice?.paid).toBe(true);
    expect(s.owedCents).toBe(0);
    expect(s.availableCents).toBeNull();
  });

  it("acusa fatura vencida sem pagamento", () => {
    const moves = [move("expense", 50000, "2026-12-01")];
    const s = summarizeCard({ cardId: card, balanceCents: -50000, limitCents: null, closingDay: 10, dueDay: 17, moves, today: "2026-12-19" });
    expect(s.closedInvoice).toMatchObject({ paid: false, overdue: true });
  });

  it("estorno reduz a fatura; sem dias configurados mostra só a dívida", () => {
    const moves = [move("expense", 10000, "2026-12-11"), move("income", 3000, "2026-12-12")];
    expect(summarizeCard({ cardId: card, balanceCents: -7000, limitCents: null, closingDay: 10, dueDay: 17, moves, today: "2026-12-12" }).openInvoiceCents).toBe(7000);
    const simple = summarizeCard({ cardId: card, balanceCents: -7000, limitCents: 10000, closingDay: null, dueDay: null, moves, today: "2026-12-12" });
    expect(simple).toMatchObject({ owedCents: 7000, availableCents: 3000, cycle: null, openInvoiceCents: null });
  });
});

import { addMonths, invoiceDue, invoiceMonthFor, invoiceRange, payableNow, planInstallments } from "@/lib/domain/cards";

describe("faturas por mês", () => {
  it("compra antes do fechamento cai na fatura do mês; no dia ou depois, na seguinte", () => {
    expect(invoiceMonthFor("2026-12-09", 10)).toBe("2026-12");
    expect(invoiceMonthFor("2026-12-10", 10)).toBe("2027-01");
    expect(invoiceMonthFor("2026-12-31", 10)).toBe("2027-01");
  });
  it("intervalo e vencimento da fatura", () => {
    expect(invoiceRange("2026-12", 10)).toEqual({ from: "2026-11-10", to: "2026-12-10" });
    expect(invoiceDue("2026-12", 10, 17)).toBe("2026-12-17");
    expect(invoiceDue("2026-12", 28, 5)).toBe("2027-01-05");
  });
  it("soma meses respeitando o fim do mês", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-12-15", 3)).toBe("2027-03-15");
  });
});

describe("parcelas", () => {
  it("divide o total e põe os centavos que sobram na 1ª", () => {
    const p = planInstallments({ amountCents: 100000, amountIs: "total", total: 3, firstNumber: 1, firstDate: "2026-12-04" });
    expect(p).toEqual([
      { number: 1, amountCents: 33334, date: "2026-12-04" },
      { number: 2, amountCents: 33333, date: "2027-01-04" },
      { number: 3, amountCents: 33333, date: "2027-02-04" },
    ]);
    expect(p.reduce((s, x) => s + x.amountCents, 0)).toBe(100000);
  });
  it("compra em andamento: parcela 4 de 10, valor de cada parcela", () => {
    const p = planInstallments({ amountCents: 12000, amountIs: "each", total: 10, firstNumber: 4, firstDate: "2026-12-04" });
    expect(p).toHaveLength(7);
    expect(p[0]).toEqual({ number: 4, amountCents: 12000, date: "2026-12-04" });
    expect(p.at(-1)).toEqual({ number: 10, amountCents: 12000, date: "2027-06-04" });
  });
  it("à vista é uma parcela só", () => {
    expect(planInstallments({ amountCents: 5000, amountIs: "total", total: 1, firstNumber: 1, firstDate: "2026-12-04" })).toEqual([{ number: 1, amountCents: 5000, date: "2026-12-04" }]);
  });
  it("parcelas futuras não entram na fatura aberta", () => {
    // TV 3x de R$ 100 comprada em 05/12; fechamento dia 10.
    const moves = planInstallments({ amountCents: 30000, amountIs: "total", total: 3, firstNumber: 1, firstDate: "2026-12-05" }).map((x) => ({
      kind: "expense" as const, status: "paid" as const, amount_cents: x.amountCents, occurred_on: x.date, account_id: "c", to_account_id: null,
    }));
    const s = summarizeCard({ cardId: "c", balanceCents: -30000, limitCents: null, closingDay: 10, dueDay: 17, moves, today: "2026-12-06" });
    expect(s.openInvoiceCents).toBe(10000); // só a 1ª parcela
    expect(s.owedCents).toBe(30000); // dívida total inclui as futuras
    expect(payableNow(s)).toEqual({ amountCents: 10000, dueDate: "2026-12-17", kind: "open", overdue: false });
  });
});
