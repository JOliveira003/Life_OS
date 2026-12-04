import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listAccounts, listBudgets, listCategories, listRecentTransactions, listTransactionsForChart, listTransactionsOfMonth } from "@/features/finance/queries";
import { MonthlyChart } from "@/features/finance/components/monthly-chart";
import { CardsPanel } from "@/features/finance/components/cards-panel";
import { cardSummaries } from "@/features/finance/cards";
import { Amount, Balance } from "@/features/finance/components/amount";
import { TransactionList } from "@/features/finance/components/transaction-list";
import { accountTypeLabel } from "@/features/finance/constants";
import { buttonClass } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { budgetStatus, monthlySeries, summarize } from "@/lib/domain/finance";
import { formatBRL } from "@/lib/domain/money";
import { currentMonth, monthLabel, shiftMonth, todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Finanças" };

export default function FinanceOverviewPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={4} />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const profile = await requireProfile();
  const month = currentMonth(profile.timezone);
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const [accounts, categories, monthTx, recent, budgets, history] = await Promise.all([
    listAccounts(),
    listCategories(),
    listTransactionsOfMonth(month),
    listRecentTransactions(8),
    listBudgets(month),
    listTransactionsForChart(months[0]!, month),
  ]);

  const active = accounts.filter((a) => !a.archived_at);
  if (active.length === 0) {
    return (
      <EmptyState
        title="Comece cadastrando uma conta"
        text="Pode ser sua conta do banco ou a carteira. Cartões de crédito também ficam em Contas, com quanto você deve em cada um."
        action={{ href: "/financas/contas/nova", label: "Cadastrar conta" }}
      />
    );
  }

  // Saldo = só o dinheiro nas contas. Cartões (dívida) ficam no quadro próprio.
  const moneyAccounts = active.filter((a) => a.type !== "credit_card");
  const total = moneyAccounts.reduce((sum, a) => sum + a.balance_cents, 0);
  const projected = moneyAccounts.reduce((sum, a) => sum + a.projected_balance_cents, 0);
  const cards = await cardSummaries(accounts, todayIn(profile.timezone));
  const owedOnCards = cards.reduce((sum, c) => sum + c.summary.owedCents, 0);
  const s = summarize(monthTx);
  const result = s.incomeCents - s.expenseCents;
  const accountsById = new Map(accounts.map((a) => [a.id, a]));
  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const topCategories = s.byCategory.slice(0, 5);
  const spentBy = new Map(s.byCategory.map((c) => [c.categoryId, c.expenseCents]));
  const budgetAlerts = budgets
    .map((b) => ({ b, st: budgetStatus(spentBy.get(b.category_id) ?? 0, b.limit_cents) }))
    .filter(({ st }) => st.level !== "ok")
    .sort((x, y) => y.st.ratio - x.st.ratio);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Saldo nas contas</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight">
            <Balance cents={total} />
          </p>
          {projected !== total && (
            <p className="mt-1 text-sm text-muted">
              Previsto com lançamentos pendentes: <Balance cents={projected} className="font-medium text-ink" />
            </p>
          )}
          {owedOnCards > 0 && (
            <p className="mt-1 text-sm text-muted">
              Descontando o que deve nos cartões: <Balance cents={total - owedOnCards} className="font-medium text-ink" />
            </p>
          )}
        </div>
        <Link href="/financas/lancamentos/novo" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden />
          Novo lançamento
        </Link>
      </div>

      <section aria-labelledby="mes" className="grid gap-3 sm:grid-cols-3">
        <h2 id="mes" className="sr-only">Resumo de {monthLabel(month)}</h2>
        <Stat label={`Receitas · ${monthLabel(month).split(" ")[0]}`} value={<Amount kind="income" cents={s.incomeCents} />}
          note={s.pendingIncomeCents ? `+ ${formatBRL(s.pendingIncomeCents)} a receber` : undefined} />
        <Stat label="Despesas" value={<Amount kind="expense" cents={s.expenseCents} />}
          note={s.pendingExpenseCents ? `+ ${formatBRL(s.pendingExpenseCents)} a pagar` : undefined} />
        <Stat label="Resultado do mês" value={<Balance cents={result} />} note={result >= 0 ? "Entrou mais do que saiu" : "Saiu mais do que entrou"} />
      </section>

      <CardsPanel cards={cards} />

      {budgetAlerts.length > 0 && (
        <section aria-labelledby="alertas" className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 id="alertas" className="text-sm font-semibold">Atenção ao orçamento</h2>
            <Link href="/financas/orcamento" className="text-sm text-muted hover:text-ink">Ver orçamento</Link>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {budgetAlerts.map(({ b, st }) => (
              <li key={b.id} className={st.level === "over" ? "text-negative" : "text-warning"}>
                {categoriesById.get(b.category_id)?.name ?? "Categoria"}:{" "}
                {st.level === "over"
                  ? `passou ${formatBRL(-st.remainingCents)} do limite`
                  : `${st.percent}% usado, restam ${formatBRL(st.remainingCents)}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      <MonthlyChart points={monthlySeries(months, history)} currentMonth={month} />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="recentes" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="recentes" className="text-base font-semibold">Últimos lançamentos</h2>
            <Link href="/financas/lancamentos" className="text-sm text-muted hover:text-ink">Ver todos</Link>
          </div>
          {recent.length ? (
            <TransactionList transactions={recent} accounts={accountsById} categories={categoriesById} />
          ) : (
            <EmptyState
              title="Nenhum lançamento ainda"
              text="Registre um gasto ou uma receita para ver seu mês tomando forma."
              action={{ href: "/financas/lancamentos/novo", label: "Fazer o primeiro lançamento" }}
            />
          )}
        </section>

        <aside className="space-y-8">
          <section aria-labelledby="contas" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="contas" className="text-base font-semibold">Contas</h2>
              <Link href="/financas/contas" className="text-sm text-muted hover:text-ink">Gerenciar</Link>
            </div>
            {moneyAccounts.length === 0 && <p className="text-sm text-muted">Nenhuma conta de dinheiro ainda.</p>}
            <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface empty:hidden">
              {moneyAccounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="text-xs text-muted">{accountTypeLabel(a.type)}</p>
                  </div>
                  <Balance cents={a.balance_cents} className="text-sm" />
                </li>
              ))}
            </ul>
          </section>

          {topCategories.length > 0 && (
            <section aria-labelledby="onde" className="space-y-3">
              <h2 id="onde" className="text-base font-semibold">Onde o dinheiro foi este mês</h2>
              <ul className="space-y-3">
                {topCategories.map(({ categoryId, expenseCents }) => {
                  const c = categoryId ? categoriesById.get(categoryId) : undefined;
                  const pct = s.expenseCents ? Math.round((expenseCents / s.expenseCents) * 100) : 0;
                  return (
                    <li key={categoryId ?? "none"} className="space-y-1.5">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="truncate">{c?.name ?? "Sem categoria"}</span>
                        <span className="tabular text-muted">{formatBRL(expenseCents)} · {pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface-2" aria-hidden>
                        <div className="h-1.5 rounded-full" style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: c?.color ?? "var(--line-strong)" }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {categories.length === 0 && (
            <p className="text-sm text-muted">
              Dica: crie categorias em <Link href="/financas/categorias" className="text-ink underline underline-offset-4">Categorias</Link> para saber onde seu dinheiro vai.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
      <p className="text-sm capitalize text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}
