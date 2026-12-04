import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { dayHeading } from "@/lib/domain/month";
import type { Account, Category, Transaction } from "@/types/database";
import { setTransactionPaid } from "../actions";
import { Amount } from "./amount";

type Lookup<T> = Map<string, T>;

export function TransactionList({
  transactions,
  accounts,
  categories,
  showDayHeadings = true,
}: {
  transactions: Transaction[];
  accounts: Lookup<Pick<Account, "name">>;
  categories: Lookup<Pick<Category, "name" | "color">>;
  showDayHeadings?: boolean;
}) {
  const days = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const list = days.get(t.occurred_on) ?? [];
    list.push(t);
    days.set(t.occurred_on, list);
  }

  return (
    <div className="space-y-6">
      {[...days.entries()].map(([day, items]) => (
        <section key={day} aria-label={dayHeading(day)}>
          {showDayHeadings && (
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{dayHeading(day)}</h3>
          )}
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {items.map((t) => (
              <Row key={t.id} t={t} accounts={accounts} categories={categories} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({
  t,
  accounts,
  categories,
}: {
  t: Transaction;
  accounts: Lookup<Pick<Account, "name">>;
  categories: Lookup<Pick<Category, "name" | "color">>;
}) {
  const category = t.category_id ? categories.get(t.category_id) : undefined;
  const account = accounts.get(t.account_id)?.name ?? "Conta removida";
  const where =
    t.kind === "transfer"
      ? `${account} → ${(t.to_account_id && accounts.get(t.to_account_id)?.name) ?? "Conta removida"}`
      : `${category?.name ?? "Sem categoria"} · ${account}`;
  const pending = t.status === "pending";

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span
        aria-hidden
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: t.kind === "transfer" ? "var(--line-strong)" : (category?.color ?? "var(--line-strong)") }}
      />
      <Link href={`/financas/lancamentos/${t.id}`} className="min-w-0 flex-1 rounded-sm hover:underline hover:underline-offset-4">
        <span className="block truncate text-sm font-medium">
          {t.description}
          {t.installment_total && <span className="ml-1.5 text-xs font-normal text-muted">{t.installment_number}/{t.installment_total}</span>}
        </span>
        <span className="block truncate text-xs text-muted">{where}</span>
      </Link>
      {pending && (
        <form action={setTransactionPaid} className="shrink-0">
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="paid" value="1" />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full border border-line-strong px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
            title={t.kind === "income" ? "Marcar como recebido" : "Marcar como pago"}
          >
            <Clock className="size-3" aria-hidden />
            <span className="hidden sm:inline">Previsto ·</span>
            <Check className="size-3" aria-hidden />
            <span className="sr-only">{t.kind === "income" ? "Marcar como recebido" : "Marcar como pago"}</span>
          </button>
        </form>
      )}
      <Amount kind={t.kind} cents={t.amount_cents} className={pending ? "text-sm opacity-60" : "text-sm font-medium"} />
    </li>
  );
}
