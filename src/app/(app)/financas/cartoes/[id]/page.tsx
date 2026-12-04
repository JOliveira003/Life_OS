import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, FastForward, Pencil } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { getAccount, lastInstallmentDates, listAccounts, listCardItems, listCategories } from "@/features/finance/queries";
import { cardSummaries } from "@/features/finance/cards";
import { CardPurchaseForm } from "@/features/finance/components/card-purchase-form";
import { buttonClass } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { invoiceDue, invoiceMonthFor, invoiceRange, payableNow } from "@/lib/domain/cards";
import { centsToInput, formatBRL } from "@/lib/domain/money";
import { isMonth, monthLabel, monthRange, shiftMonth, todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Cartão" };

const dm = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

export default function CardPage({ params, searchParams }: PageProps<"/financas/cartoes/[id]">) {
  return (
    <Suspense fallback={<ListSkeleton rows={6} />}>
      <Card params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Card({
  params,
  searchParams,
}: {
  params: PageProps<"/financas/cartoes/[id]">["params"];
  searchParams: PageProps<"/financas/cartoes/[id]">["searchParams"];
}) {
  const [{ id }, sp, profile] = await Promise.all([params, searchParams, requireProfile()]);
  const card = await getAccount(id);
  if (card.type !== "credit_card") notFound();
  const today = todayIn(profile.timezone);
  const [accounts, categories] = await Promise.all([listAccounts(), listCategories()]);
  const summary = (await cardSummaries(accounts, today)).find((c) => c.id === id)?.summary;
  const hasCycle = Boolean(card.closing_day && card.due_day);

  // Fatura exibida: por padrão, a que está aberta hoje.
  const currentInvoice = hasCycle ? invoiceMonthFor(today, card.closing_day!) : today.slice(0, 7);
  const invoice = isMonth(sp.fatura) ? sp.fatura : currentInvoice;
  const range = hasCycle ? invoiceRange(invoice, card.closing_day!) : { from: monthRange(invoice).from, to: monthRange(invoice).to };
  const due = hasCycle ? invoiceDue(invoice, card.closing_day!, card.due_day!) : null;
  const status = !hasCycle ? null : invoice < currentInvoice ? "Fechada" : invoice === currentInvoice ? "Aberta" : "Futura";

  const items = await listCardItems(id, range.from, range.to);
  const purchases = items.filter((t) => t.account_id === id);
  const payments = items.filter((t) => t.kind === "transfer" && t.to_account_id === id);
  const invoiceTotal = purchases.reduce((s, t) => s + (t.kind === "income" ? -t.amount_cents : t.kind === "expense" ? t.amount_cents : 0), 0);
  const groups = [...new Set(purchases.map((t) => t.installment_group).filter((g): g is string => Boolean(g)))];
  const lastDates = await lastInstallmentDates(groups);
  const firstFutureDate = hasCycle ? invoiceRange(shiftMonth(currentInvoice, 1), card.closing_day!).from : today;
  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const pay = summary ? payableNow(summary) : null;
  const owed = summary?.owedCents ?? Math.max(0, -card.balance_cents);
  const href = (m: string) => `/financas/cartoes/${id}?fatura=${m}`;

  return (
    <div className="space-y-6">
      {sp.aviso === "antecipado" && <Notice tone="success">Parcelas antecipadas: o valor entrou na fatura atual.</Notice>}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/financas/cartoes" className="text-sm text-muted hover:text-ink">← Cartões</Link>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-semibold">
            <span className="size-3 rounded-full" style={{ backgroundColor: card.color }} aria-hidden />
            {card.name}
          </h2>
          <p className="text-sm text-muted">
            {hasCycle ? `Fecha dia ${card.closing_day} · vence dia ${card.due_day}` : "Sem dias de fechamento e vencimento"}
            {card.credit_limit_cents ? ` · limite ${formatBRL(card.credit_limit_cents)}` : ""}
          </p>
        </div>
        <Link href={`/financas/contas/${id}`} className={buttonClass("ghost", "h-9")}>
          <Pencil className="size-3.5" aria-hidden />
          Editar cartão
        </Link>
      </div>

      {!hasCycle && (
        <Notice tone="info">
          Para separar as faturas e saber quanto pagar até quando,{" "}
          <Link href={`/financas/contas/${id}`} className="underline underline-offset-4">informe os dias de fechamento e vencimento</Link>. Enquanto isso, as compras aparecem por mês.
        </Notice>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        {pay && (
          <div className={cn("rounded-[var(--radius-card)] border p-4 sm:col-span-1", pay.overdue ? "border-negative/40 bg-negative-soft" : "border-accent/30 bg-accent-soft")}>
            <p className="text-xs text-muted">{pay.kind === "closed" ? "Fatura fechada a pagar" : "Fatura atual"}</p>
            <p className="tabular mt-1 text-2xl font-semibold">{formatBRL(pay.amountCents)}</p>
            <p className={cn("text-sm", pay.overdue ? "font-medium text-negative" : "text-muted")}>
              {pay.overdue ? "venceu" : "pagar até"} {dm(pay.dueDate)}
            </p>
          </div>
        )}
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
          <p className="text-xs text-muted">Deve no total</p>
          <p className="tabular mt-1 text-2xl font-semibold">{formatBRL(owed)}</p>
          <p className="text-sm text-muted">inclui parcelas futuras</p>
        </div>
        {summary?.limitCents && (
          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <p className="text-xs text-muted">Limite disponível</p>
            <p className="tabular mt-1 text-2xl font-semibold">{formatBRL(Math.max(0, summary.availableCents!))}</p>
            <p className="text-sm text-muted">{summary.usedPercent}% usado</p>
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {owed > 0 && (
          <Link
            href={`/financas/lancamentos/novo?${new URLSearchParams({
              tipo: "transfer",
              para: id,
              descricao: `Pagamento de fatura ${card.name}`,
              ...(pay && pay.amountCents > 0 ? { valor: centsToInput(pay.amountCents) } : {}),
            })}`}
            className={buttonClass("primary")}
          >
            Pagar fatura
          </Link>
        )}
      </div>

      <section aria-labelledby="lancar-titulo" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
        <h3 id="lancar-titulo" className="mb-4 text-base font-semibold">Lançar compra no {card.name}</h3>
        <CardPurchaseForm cardId={id} today={today} categories={categories.filter((c) => c.kind === "expense" && !c.archived_at)} />
      </section>

      <section aria-labelledby="fatura" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href={href(shiftMonth(invoice, -1))} className="grid size-9 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface text-muted hover:text-ink" aria-label="Fatura anterior">
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
            <h3 id="fatura" className="min-w-40 text-center text-base font-semibold capitalize">Fatura de {monthLabel(invoice)}</h3>
            <Link href={href(shiftMonth(invoice, 1))} className="grid size-9 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface text-muted hover:text-ink" aria-label="Próxima fatura">
              <ChevronRight className="size-4" aria-hidden />
            </Link>
            {invoice !== currentInvoice && <Link href={href(currentInvoice)} className="text-sm text-muted hover:text-ink">Atual</Link>}
          </div>
          <p className="text-sm text-muted">
            {status && <span className="font-medium text-ink">{status}</span>}
            {hasCycle && ` · compras de ${dm(range.from)} a ${dm(shiftDay(range.to, -1))}`}
            {due && ` · vence ${dm(due)}`}
          </p>
        </div>

        <div className="flex items-baseline justify-between rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3">
          <span className="text-sm text-muted">Total da fatura</span>
          <span className="tabular text-lg font-semibold">{formatBRL(Math.max(0, invoiceTotal))}</span>
        </div>

        {purchases.length === 0 && payments.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">Nenhuma compra nesta fatura.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {purchases.map((t) => {
              const cat = t.category_id ? categoriesById.get(t.category_id) : undefined;
              const hasFuture = t.installment_group ? (lastDates.get(t.installment_group) ?? "") >= firstFutureDate : false;
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="tabular w-11 shrink-0 text-xs text-muted">{dm(t.occurred_on)}</span>
                  <Link href={`/financas/lancamentos/${t.id}`} className="min-w-0 flex-1 hover:underline hover:underline-offset-4">
                    <span className="block truncate text-sm">
                      {t.description}
                      {t.installment_total && <span className="ml-1.5 text-xs text-muted">{t.installment_number}/{t.installment_total}</span>}
                    </span>
                    <span className="block text-xs text-muted">{t.kind === "income" ? "Estorno / crédito" : (cat?.name ?? "Sem categoria")}</span>
                  </Link>
                  {hasFuture && (
                    <Link
                      href={`/financas/cartoes/${id}/antecipar?grupo=${t.installment_group}`}
                      className="hidden items-center gap-1 rounded-full border border-line-strong px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent sm:inline-flex"
                    >
                      <FastForward className="size-3" aria-hidden />
                      Antecipar
                    </Link>
                  )}
                  <span className={cn("tabular whitespace-nowrap text-sm font-medium", t.kind === "income" && "text-accent")}>
                    {t.kind === "income" ? "−" : ""}
                    {formatBRL(t.amount_cents)}
                  </span>
                </li>
              );
            })}
            {payments.map((t) => (
              <li key={t.id} className="flex items-center gap-3 bg-surface-2/40 px-4 py-3">
                <span className="tabular w-11 shrink-0 text-xs text-muted">{dm(t.occurred_on)}</span>
                <Link href={`/financas/lancamentos/${t.id}`} className="min-w-0 flex-1 text-sm hover:underline hover:underline-offset-4">
                  {t.description}
                  <span className="block text-xs text-muted">Pagamento</span>
                </Link>
                <span className="tabular whitespace-nowrap text-sm text-accent">{formatBRL(t.amount_cents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function shiftDay(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
