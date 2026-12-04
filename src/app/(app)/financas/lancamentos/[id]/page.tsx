import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTransaction, listAccounts, listCategories } from "@/features/finance/queries";
import { deleteTransaction } from "@/features/finance/actions";
import { TransactionForm } from "@/features/finance/components/transaction-form";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { centsToInput } from "@/lib/domain/money";

export const metadata: Metadata = { title: "Editar lançamento" };

export default function EditTransactionPage({ params }: PageProps<"/financas/lancamentos/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-lg font-semibold">Editar lançamento</h2>
      <Suspense fallback={<div className="rounded-[var(--radius-card)] border border-line bg-surface p-6"><FormSkeleton fields={5} /></div>}>
        <EditTransaction params={params} />
      </Suspense>
    </div>
  );
}

async function EditTransaction({ params }: { params: PageProps<"/financas/lancamentos/[id]">["params"] }) {
  const { id } = await params;
  const [t, accounts, categories] = await Promise.all([getTransaction(id), listAccounts(), listCategories()]);
  return (
    <>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <TransactionForm
          defaults={{
            id: t.id,
            kind: t.kind,
            amount: centsToInput(t.amount_cents),
            description: t.description,
            occurredOn: t.occurred_on,
            accountId: t.account_id,
            toAccountId: t.to_account_id ?? "",
            categoryId: t.category_id ?? "",
            pending: t.status === "pending",
          }}
          accounts={accounts}
          categories={categories}
          cancelHref={`/financas/lancamentos?mes=${t.occurred_on.slice(0, 7)}`}
        />
      </div>
      {t.installment_group ? (
        <div className="space-y-2 rounded-[var(--radius-card)] border border-line bg-surface p-4 text-sm">
          <p>
            Parcela <strong>{t.installment_number}/{t.installment_total}</strong>. As alterações acima valem só para esta parcela.
          </p>
          <Link href={`/financas/cartoes/${t.account_id}/antecipar?grupo=${t.installment_group}`} className="underline underline-offset-4">
            Ver todas as parcelas, antecipar ou excluir a compra inteira
          </Link>
          <div className="pt-2">
            <ConfirmDelete action={deleteTransaction} id={t.id} label="Excluir só esta parcela" />
          </div>
        </div>
      ) : (
        <ConfirmDelete action={deleteTransaction} id={t.id} label="Excluir lançamento" />
      )}
    </>
  );
}
