import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireProfile } from "@/features/auth/session";
import { getAccount, listInstallmentGroup } from "@/features/finance/queries";
import { deleteInstallmentGroup } from "@/features/finance/actions";
import { AnticipateForm } from "@/features/finance/components/anticipate-form";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { cardCycle } from "@/lib/domain/cards";
import { formatBRL } from "@/lib/domain/money";
import { todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Antecipar parcelas" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dm = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export default function AnticipatePage({ params, searchParams }: PageProps<"/financas/cartoes/[id]/antecipar">) {
  return (
    <div className="max-w-xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <Anticipate params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Anticipate({
  params,
  searchParams,
}: {
  params: PageProps<"/financas/cartoes/[id]/antecipar">["params"];
  searchParams: PageProps<"/financas/cartoes/[id]/antecipar">["searchParams"];
}) {
  const [{ id }, sp, profile] = await Promise.all([params, searchParams, requireProfile()]);
  const group = typeof sp.grupo === "string" && UUID.test(sp.grupo) ? sp.grupo : null;
  if (!group) notFound();
  const [card, items] = await Promise.all([getAccount(id), listInstallmentGroup(group)]);
  if (card.type !== "credit_card" || items.length === 0 || items[0]!.account_id !== id) notFound();

  const today = todayIn(profile.timezone);
  const firstFuture = card.closing_day ? cardCycle(today, card.closing_day, card.closing_day).nextClosing : today;
  const future = items.filter((t) => t.occurred_on >= firstFuture);
  const sum = future.reduce((s, t) => s + t.amount_cents, 0);
  const first = items[0]!;

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{first.description}</h1>
        <p className="text-sm text-muted">
          {card.name} · compra em {first.installment_total}x
        </p>
      </div>

      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface text-sm">
        {items.map((t) => (
          <li key={t.id} className={`flex justify-between gap-3 px-4 py-2 ${t.occurred_on < firstFuture ? "text-muted" : ""}`}>
            <span>
              Parcela {t.installment_number}/{t.installment_total} · {dm(t.occurred_on)}
            </span>
            <span className="tabular">{formatBRL(t.amount_cents)}</span>
          </li>
        ))}
      </ul>

      {future.length === 0 ? (
        <p className="text-sm text-muted">Todas as parcelas já estão na fatura atual ou em faturas anteriores.</p>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <p className="text-sm">
            <strong className="font-semibold">{future.length} {future.length === 1 ? "parcela futura" : "parcelas futuras"}</strong> somam{" "}
            <strong className="tabular font-semibold">{formatBRL(sum)}</strong>. Ao antecipar, elas saem das próximas faturas e entram de uma vez na fatura atual.
          </p>
          <AnticipateForm cardId={id} group={group} />
        </div>
      )}

      <div className="space-y-2 border-t border-line pt-6">
        <p className="text-sm text-muted">Lançou errado? Excluir apaga todas as parcelas desta compra.</p>
        <ConfirmDelete action={deleteInstallmentGroup} id={group} label="Excluir compra inteira" />
      </div>
    </>
  );
}
