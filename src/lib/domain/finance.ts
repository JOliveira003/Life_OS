import type { Transaction } from "@/types/database";

export type MonthSummary = {
  incomeCents: number;
  expenseCents: number;
  pendingIncomeCents: number;
  pendingExpenseCents: number;
  byCategory: { categoryId: string | null; expenseCents: number }[];
};

/** Totais do mês. Transferências não contam como receita nem despesa. */
export function summarize(transactions: Pick<Transaction, "kind" | "status" | "amount_cents" | "category_id">[]): MonthSummary {
  const s: MonthSummary = { incomeCents: 0, expenseCents: 0, pendingIncomeCents: 0, pendingExpenseCents: 0, byCategory: [] };
  const byCat = new Map<string | null, number>();
  for (const t of transactions) {
    if (t.kind === "transfer") continue;
    const paid = t.status === "paid";
    if (t.kind === "income") {
      if (paid) s.incomeCents += t.amount_cents;
      else s.pendingIncomeCents += t.amount_cents;
    } else {
      if (paid) s.expenseCents += t.amount_cents;
      else s.pendingExpenseCents += t.amount_cents;
      if (paid) byCat.set(t.category_id, (byCat.get(t.category_id) ?? 0) + t.amount_cents);
    }
  }
  s.byCategory = [...byCat.entries()]
    .map(([categoryId, expenseCents]) => ({ categoryId, expenseCents }))
    .sort((a, b) => b.expenseCents - a.expenseCents);
  return s;
}

export type BudgetLevel = "ok" | "warning" | "over";

/** Situação de um orçamento: alerta a partir de 80%, estourado acima de 100%. */
export function budgetStatus(spentCents: number, limitCents: number) {
  const ratio = limitCents > 0 ? spentCents / limitCents : 0;
  const level: BudgetLevel = ratio > 1 ? "over" : ratio >= 0.8 ? "warning" : "ok";
  return {
    ratio,
    percent: Math.round(ratio * 100),
    remainingCents: limitCents - spentCents,
    level,
  };
}

export type MonthPoint = { month: string; incomeCents: number; expenseCents: number };

/** Receitas e despesas pagas por mês, na ordem dos meses pedidos (meses vazios = 0). */
export function monthlySeries(
  months: string[],
  transactions: Pick<Transaction, "kind" | "status" | "amount_cents" | "occurred_on">[],
): MonthPoint[] {
  const points = new Map(months.map((m) => [m, { month: m, incomeCents: 0, expenseCents: 0 }]));
  for (const t of transactions) {
    if (t.status !== "paid" || t.kind === "transfer") continue;
    const p = points.get(t.occurred_on.slice(0, 7));
    if (!p) continue;
    if (t.kind === "income") p.incomeCents += t.amount_cents;
    else p.expenseCents += t.amount_cents;
  }
  return months.map((m) => points.get(m)!);
}
