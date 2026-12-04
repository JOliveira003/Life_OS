import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Copy } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listBudgets, listCategories, listTransactionsOfMonth } from "@/features/finance/queries";
import { copyPreviousBudgets } from "@/features/finance/actions";
import { BudgetRow } from "@/features/finance/components/budget-row";
import { MonthNav } from "@/features/finance/components/month-nav";
import { SubmitButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { budgetStatus, summarize } from "@/lib/domain/finance";
import { centsToInput, formatBRL } from "@/lib/domain/money";
import { currentMonth, isMonth, monthLabel, shiftMonth } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Orçamento" };

export default function BudgetPage({ searchParams }: PageProps<"/financas/orcamento">) {
  return (
    <Suspense fallback={<ListSkeleton rows={6} />}>
      <Budget searchParams={searchParams} />
    </Suspense>
  );
}

async function Budget({ searchParams }: { searchParams: PageProps<"/financas/orcamento">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  const month = isMonth(params.mes) ? params.mes : currentMonth(profile.timezone);
  const [categories, budgets, previousBudgets, transactions] = await Promise.all([
    listCategories(),
    listBudgets(month),
    listBudgets(shiftMonth(month, -1)),
    listTransactionsOfMonth(month),
  ]);

  const expenseCategories = categories.filter((c) => c.kind === "expense");
  const byCategory = new Map(budgets.map((b) => [b.category_id, b.limit_cents]));
  const spent = new Map(summarize(transactions).byCategory.map((c) => [c.categoryId, c.expenseCents]));
  // Arquivadas só aparecem se tiverem gasto ou limite neste mês.
  const rows = expenseCategories.filter((c) => !c.archived_at || spent.has(c.id) || byCategory.has(c.id));

  if (expenseCategories.length === 0) {
    return (
      <EmptyState
        title="Crie categorias de despesa primeiro"
        text="O orçamento define quanto você quer gastar em cada categoria por mês."
        action={{ href: "/financas/categorias", label: "Ir para categorias" }}
      />
    );
  }

  const totalLimit = budgets.reduce((s, b) => s + b.limit_cents, 0);
  const spentInBudgeted = budgets.reduce((s, b) => s + (spent.get(b.category_id) ?? 0), 0);
  const total = totalLimit ? budgetStatus(spentInBudgeted, totalLimit) : null;
  const uncategorized = spent.get(null) ?? 0;
  const canCopy = previousBudgets.some((b) => !byCategory.has(b.category_id));

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} hrefFor={(m) => `/financas/orcamento?mes=${m}`} />
        {canCopy && (
          <form action={copyPreviousBudgets}>
            <input type="hidden" name="month" value={month} />
            <SubmitButton variant="secondary" pendingLabel="Copiando…">
              <Copy className="size-4" aria-hidden />
              Copiar limites de {monthLabel(shiftMonth(month, -1)).split(" ")[0]}
            </SubmitButton>
          </form>
        )}
      </div>

      {total ? (
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
          <p className="text-sm text-muted">Orçamento de {monthLabel(month)}</p>
          <p className="mt-1 text-xl font-semibold tabular">
            {formatBRL(spentInBudgeted)} <span className="text-base font-normal text-muted">de {formatBRL(totalLimit)}</span>
          </p>
          <div className="mt-3 h-2 rounded-full bg-surface-2" aria-hidden>
            <div
              className="h-2 rounded-full"
              style={{
                width: `${Math.min(total.percent, 100)}%`,
                backgroundColor: total.level === "over" ? "var(--negative)" : total.level === "warning" ? "var(--warning)" : "var(--accent)",
              }}
            />
          </div>
          <p className="mt-2 text-sm text-muted">
            {total.level === "over"
              ? `Você passou ${formatBRL(-total.remainingCents)} do total planejado.`
              : `${total.percent}% usado · ${formatBRL(total.remainingCents)} disponível nas categorias com limite.`}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted">
          Defina um limite mensal nas categorias que você quer acompanhar. Deixe vazio para não ter limite.
        </p>
      )}

      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        {rows.map((c) => (
          <BudgetRow
            key={`${c.id}-${month}-${byCategory.get(c.id) ?? 0}`}
            categoryId={c.id}
            name={c.name}
            color={c.color}
            month={month}
            spentCents={spent.get(c.id) ?? 0}
            limitCents={byCategory.get(c.id) ?? null}
            limitInput={byCategory.has(c.id) ? centsToInput(byCategory.get(c.id)!) : ""}
          />
        ))}
      </ul>

      {uncategorized > 0 && (
        <p className="text-sm text-muted">
          {formatBRL(uncategorized)} em despesas sem categoria neste mês não entram no orçamento.{" "}
          <Link href={`/financas/lancamentos?mes=${month}`} className="text-ink underline underline-offset-4">Ver lançamentos</Link>
        </p>
      )}
    </div>
  );
}
