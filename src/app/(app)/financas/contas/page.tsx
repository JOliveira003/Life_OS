import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { listAccounts, type AccountWithBalance } from "@/features/finance/queries";
import { Balance } from "@/features/finance/components/amount";
import { accountTypeLabel } from "@/features/finance/constants";
import { buttonClass } from "@/components/ui/button-styles";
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
  const active = accounts.filter((a) => !a.archived_at);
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
        <p className="text-sm text-muted">{active.length} {active.length === 1 ? "conta ativa" : "contas ativas"}</p>
        <Link href="/financas/contas/nova" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden />
          Nova conta
        </Link>
      </div>
      <AccountList accounts={active} />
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
          <Link href={`/financas/contas/${a.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2/60">
            <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.name}</p>
              <p className="text-xs text-muted">{accountTypeLabel(a.type)}</p>
            </div>
            <div className="text-right">
              <Balance cents={a.balance_cents} className="text-sm font-medium" />
              {a.projected_balance_cents !== a.balance_cents && (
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
