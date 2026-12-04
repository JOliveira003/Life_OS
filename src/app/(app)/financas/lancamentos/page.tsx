import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listAccounts, listCategories, listTransactionsOfMonth } from "@/features/finance/queries";
import { Amount, Balance } from "@/features/finance/components/amount";
import { AccountFilter } from "@/features/finance/components/account-filter";
import { MonthNav } from "@/features/finance/components/month-nav";
import { TransactionList } from "@/features/finance/components/transaction-list";
import { buttonClass } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { summarize } from "@/lib/domain/finance";
import { currentMonth, isMonth, monthLabel } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Lançamentos" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TransactionsPage({ searchParams }: PageProps<"/financas/lancamentos">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Transactions searchParams={searchParams} />
    </Suspense>
  );
}

async function Transactions({ searchParams }: { searchParams: PageProps<"/financas/lancamentos">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  const month = isMonth(params.mes) ? params.mes : currentMonth(profile.timezone);
  const accountId = typeof params.conta === "string" && UUID.test(params.conta) ? params.conta : undefined;

  const [accounts, categories, transactions] = await Promise.all([
    listAccounts(),
    listCategories(),
    listTransactionsOfMonth(month, { accountId }),
  ]);

  if (accounts.length === 0) {
    return (
      <EmptyState
        title="Cadastre uma conta primeiro"
        text="Todo lançamento sai de (ou entra em) uma conta: banco, carteira ou cartão."
        action={{ href: "/financas/contas/nova", label: "Cadastrar conta" }}
      />
    );
  }

  const s = summarize(transactions);
  const hrefFor = (m: string) => `/financas/lancamentos?mes=${m}${accountId ? `&conta=${accountId}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} hrefFor={hrefFor} />
        <div className="flex flex-wrap items-center gap-2">
          <AccountFilter accounts={accounts.map((a) => ({ id: a.id, name: a.name }))} value={accountId ?? ""} month={month} />
          <Link href={`/financas/lancamentos/novo`} className={buttonClass("primary")}>
            <Plus className="size-4" aria-hidden />
            Novo
          </Link>
        </div>
      </div>

      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div><dt className="text-muted">Receitas</dt><dd className="font-medium"><Amount kind="income" cents={s.incomeCents} /></dd></div>
        <div><dt className="text-muted">Despesas</dt><dd className="font-medium"><Amount kind="expense" cents={s.expenseCents} /></dd></div>
        <div><dt className="text-muted">Resultado</dt><dd className="font-medium"><Balance cents={s.incomeCents - s.expenseCents} /></dd></div>
        {(s.pendingExpenseCents > 0 || s.pendingIncomeCents > 0) && (
          <div>
            <dt className="text-muted">Previstos</dt>
            <dd className="font-medium">
              {s.pendingExpenseCents > 0 && <Amount kind="expense" cents={s.pendingExpenseCents} className="mr-2" />}
              {s.pendingIncomeCents > 0 && <Amount kind="income" cents={s.pendingIncomeCents} />}
            </dd>
          </div>
        )}
      </dl>

      {transactions.length ? (
        <TransactionList
          transactions={transactions}
          accounts={new Map(accounts.map((a) => [a.id, a]))}
          categories={new Map(categories.map((c) => [c.id, c]))}
        />
      ) : (
        <EmptyState
          title={`Nada lançado em ${monthLabel(month)}`}
          text={accountId ? "Nenhum lançamento nesta conta neste mês." : "Registre gastos, receitas e transferências deste mês."}
          action={{ href: "/financas/lancamentos/novo", label: "Novo lançamento" }}
        />
      )}
    </div>
  );
}
