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
