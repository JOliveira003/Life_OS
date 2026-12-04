import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { listAccounts, type AccountWithBalance } from "@/features/finance/queries";
import { Balance } from "@/features/finance/components/amount";
import { accountTypeLabel } from "@/features/finance/constants";
import { buttonClass } from "@/components/ui/button-styles";
import { formatBRL } from "@/lib/domain/money";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";

export const metadata: Metadata = { title: "Contas" };

export default function AccountsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Accounts />
    </Suspense>
  );
}

async function Accounts() {
  const accounts = await listAccounts();
  const active = accounts.filter((a) => !a.archived_at && a.type !== "credit_card");
  const cards = accounts.filter((a) => !a.archived_at && a.type === "credit_card");
  const archived = accounts.filter((a) => a.archived_at);

  if (accounts.length === 0) {
    return (
      <EmptyState
        title="Nenhuma conta cadastrada"
        text="Cadastre suas contas de banco, a carteira e os cartões. O saldo de cada uma é calculado a partir dos lançamentos."
        action={{ href: "/financas/contas/nova", label: "Cadastrar conta" }}
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Contas</h2>
        <Link href="/financas/contas/nova" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden />
          Nova conta
        </Link>
      </div>
      {active.length > 0 && <AccountList accounts={active} />}

      <div className="flex items-center justify-between pt-2">
        <h2 className="text-base font-semibold">Cartões de crédito</h2>
        <Link href="/financas/contas/nova?tipo=cartao" className={buttonClass("secondary", "h-9")}>
          <Plus className="size-4" aria-hidden />
          Novo cartão
        </Link>
      </div>
      {cards.length > 0 ? (
        <AccountList accounts={cards} />
      ) : (
        <p className="text-sm text-muted">Nenhum cartão cadastrado.</p>
      )}
      {archived.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm text-muted hover:text-ink">
            Arquivadas ({archived.length})
          </summary>
          <div className="mt-3 opacity-75">
            <AccountList accounts={archived} />
          </div>
        </details>
      )}
    </div>
  );
}

function AccountList({ accounts }: { accounts: AccountWithBalance[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      {accounts.map((a) => (
        <li key={a.id}>
          <Link href={a.type === "credit_card" ? `/financas/cartoes/${a.id}` : `/financas/contas/${a.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2/60">
            <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.name}</p>
              <p className="text-xs text-muted">{accountTypeLabel(a.type)}</p>
            </div>
            <div className="text-right">
              {a.type === "credit_card" ? (
                <p className="tabular text-sm font-medium">
                  <span className="mr-1 text-xs font-normal text-muted">deve</span>
                  {formatBRL(Math.max(0, -a.balance_cents))}
                </p>
              ) : (
                <Balance cents={a.balance_cents} className="text-sm font-medium" />
              )}
              {a.type !== "credit_card" && a.projected_balance_cents !== a.balance_cents && (
                <p className="text-xs text-muted">
                  previsto <Balance cents={a.projected_balance_cents} />
                </p>
              )}
            </div>
            <ChevronRight className="size-4 text-muted" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
