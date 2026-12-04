import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { countTransactionsUsing, getAccount } from "@/features/finance/queries";
import { deleteAccount, setAccountArchived } from "@/features/finance/actions";
import { AccountForm } from "@/features/finance/components/account-form";
import { Balance } from "@/features/finance/components/amount";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { centsToInput, formatBRL } from "@/lib/domain/money";

export const metadata: Metadata = { title: "Editar conta" };

export default function EditAccountPage({ params }: PageProps<"/financas/contas/[id]">) {
  return (
    <div className="max-w-xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <EditAccount params={params} />
      </Suspense>
    </div>
  );
}

async function EditAccount({ params }: { params: PageProps<"/financas/contas/[id]">["params"] }) {
  const { id } = await params;
  const [account, used] = await Promise.all([getAccount(id), countTransactionsUsing("account", id)]);
  const archived = Boolean(account.archived_at);

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{account.name}</h2>
          <p className="text-sm text-muted">
            {account.type === "credit_card" ? (
              <>
                Deve agora <span className="tabular font-medium text-ink">{formatBRL(Math.max(0, -account.balance_cents))}</span> ·{" "}
              </>
            ) : (
              <>
                Saldo atual <Balance cents={account.balance_cents} className="font-medium text-ink" /> ·{" "}
              </>
            )}
            <Link href={`/financas/lancamentos?conta=${account.id}`} className="underline underline-offset-4 hover:text-ink">
              {used} {used === 1 ? "lançamento" : "lançamentos"}
            </Link>
          </p>
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <AccountForm
          defaults={{
            id: account.id,
            name: account.name,
            type: account.type,
            openingBalance:
              account.type === "credit_card"
                ? account.opening_balance_cents === 0
                  ? ""
                  : centsToInput(-account.opening_balance_cents)
                : centsToInput(account.opening_balance_cents),
            color: account.color,
            creditLimit: account.credit_limit_cents ? centsToInput(account.credit_limit_cents) : "",
            closingDay: account.closing_day ? String(account.closing_day) : "",
            dueDay: account.due_day ? String(account.due_day) : "",
          }}
        />
      </div>

      <section className="space-y-3 border-t border-line pt-6">
        <h3 className="text-sm font-semibold">{archived ? "Conta arquivada" : "Arquivar ou excluir"}</h3>
        <p className="text-sm text-muted">
          {archived
            ? "Ela não aparece nos formulários nem no saldo total, mas o histórico continua guardado."
            : used > 0
              ? "Arquivar esconde a conta dos formulários e do saldo total, sem apagar o histórico. Para excluir, ela não pode ter lançamentos."
              : "Esta conta não tem lançamentos e pode ser excluída."}
        </p>
        <div className="flex flex-wrap gap-2">
          <form action={setAccountArchived}>
            <input type="hidden" name="id" value={account.id} />
            <input type="hidden" name="archive" value={archived ? "0" : "1"} />
            <Button type="submit" variant="secondary">
              {archived ? <ArchiveRestore className="size-4" aria-hidden /> : <Archive className="size-4" aria-hidden />}
              {archived ? "Reativar conta" : "Arquivar conta"}
            </Button>
          </form>
          {used === 0 && <ConfirmDelete action={deleteAccount} id={account.id} label="Excluir conta" />}
        </div>
      </section>
    </>
  );
}
