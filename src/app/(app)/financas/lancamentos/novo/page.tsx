import type { Metadata } from "next";
import { Suspense } from "react";
import { requireProfile } from "@/features/auth/session";
import { listAccounts, listCategories } from "@/features/finance/queries";
import { TransactionForm } from "@/features/finance/components/transaction-form";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSkeleton } from "@/components/ui/skeleton";
import { todayIn } from "@/lib/domain/month";
import type { TransactionKind } from "@/types/database";

export const metadata: Metadata = { title: "Novo lançamento" };

const KINDS: TransactionKind[] = ["expense", "income", "transfer"];

export default function NewTransactionPage({ searchParams }: PageProps<"/financas/lancamentos/novo">) {
  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-lg font-semibold">Novo lançamento</h2>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <Suspense fallback={<FormSkeleton fields={5} />}>
          <NewTransaction searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function NewTransaction({ searchParams }: { searchParams: PageProps<"/financas/lancamentos/novo">["searchParams"] }) {
  const [profile, params, accounts, categories] = await Promise.all([
    requireProfile(),
    searchParams,
    listAccounts(),
    listCategories(),
  ]);
  const active = accounts.filter((a) => !a.archived_at);
  if (active.length === 0) {
    return (
      <EmptyState
        title="Cadastre uma conta primeiro"
        text="Todo lançamento sai de (ou entra em) uma conta: banco, carteira ou cartão."
        action={{ href: "/financas/contas/nova", label: "Cadastrar conta" }}
      />
    );
  }
  const kind = KINDS.includes(params.tipo as TransactionKind) ? (params.tipo as TransactionKind) : "expense";
  // Atalhos: "Pagar fatura" (para=cartão) e "Lançar compra" (de=cartão).
  const pick = (v: unknown) => (typeof v === "string" && active.some((a) => a.id === v) ? v : null);
  const from = pick(params.de);
  const to = pick(params.para);
  const firstMoneyAccount = active.find((a) => a.type !== "credit_card" && a.id !== to) ?? active.find((a) => a.id !== to) ?? active[0]!;
  const amount = typeof params.valor === "string" && /^[\d.,]{1,20}$/.test(params.valor) ? params.valor : "";
  const description = typeof params.descricao === "string" ? params.descricao.slice(0, 140) : "";
  return (
    <TransactionForm
      defaults={{
        kind,
        amount,
        description,
        occurredOn: todayIn(profile.timezone),
        accountId: from ?? firstMoneyAccount.id,
        toAccountId: to ?? "",
        categoryId: "",
        pending: false,
      }}
      accounts={active}
      categories={categories}
      cancelHref="/financas/lancamentos"
    />
  );
}
