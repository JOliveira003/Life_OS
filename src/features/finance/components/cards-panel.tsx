import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { centsToInput, formatBRL } from "@/lib/domain/money";
import type { CardWithSummary } from "../cards";

function payHref(card: CardWithSummary) {
  const s = card.summary;
  const amount = s.closedInvoice && !s.closedInvoice.paid ? s.closedInvoice.amountCents : s.owedCents;
  const q = new URLSearchParams({ tipo: "transfer", para: card.id, descricao: `Pagamento de fatura ${card.name}` });
  if (amount > 0) q.set("valor", centsToInput(amount));
  return `/financas/lancamentos/novo?${q}`;
}

/** Datas de fatura são sempre próximas: "17/12". */
const dm = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

export function CardsPanel({ cards }: { cards: CardWithSummary[] }) {
  const totalOwed = cards.reduce((s, c) => s + c.summary.owedCents, 0);

  return (
    <section aria-labelledby="cartoes" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="cartoes" className="text-base font-semibold">
          Cartões de crédito
          {cards.length > 0 && <span className="ml-2 font-normal text-muted">· você deve {formatBRL(totalOwed)}</span>}
        </h2>
        <Link href="/financas/contas/nova?tipo=cartao" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <Plus className="size-3.5" aria-hidden />
          Cartão
        </Link>
      </div>

      {cards.length === 0 ? (
        <Link
          href="/financas/contas/nova?tipo=cartao"
          className="flex items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-4 text-sm text-muted hover:text-ink"
        >
          <CreditCard className="size-5" aria-hidden />
          Adicione seus cartões para ver quanto deve em cada um e quando vence a fatura.
        </Link>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {cards.map((c) => {
            const s = c.summary;
            const closed = s.closedInvoice;
            return (
              <article key={c.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/financas/contas/${c.id}`} className="flex min-w-0 items-center gap-2 hover:underline hover:underline-offset-4">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
                    <span className="truncate text-sm font-medium">{c.name}</span>
                  </Link>
                  {s.creditCents > 0 && <span className="text-xs text-accent">crédito de {formatBRL(s.creditCents)}</span>}
                </div>

                <p className="mt-2 text-xs text-muted">Você deve</p>
                <p className={cn("tabular text-2xl font-semibold", s.owedCents > 0 ? "text-ink" : "text-muted")}>{formatBRL(s.owedCents)}</p>

                {s.limitCents !== null && (
                  <div className="mt-2 space-y-1">
                    <div
                      className="h-1.5 rounded-full bg-surface-2"
                      role="progressbar"
                      aria-label={`${s.usedPercent}% do limite usado`}
                      aria-valuenow={s.usedPercent ?? 0}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-1.5 rounded-full"
                        style={{
                          width: `${Math.max(s.usedPercent ?? 0, 1)}%`,
                          backgroundColor: (s.usedPercent ?? 0) >= 90 ? "var(--negative)" : (s.usedPercent ?? 0) >= 70 ? "var(--warning)" : c.color,
                        }}
                      />
                    </div>
                    <p className="tabular text-xs text-muted">
                      Disponível {formatBRL(Math.max(0, s.availableCents!))} de {formatBRL(s.limitCents)}
                    </p>
                  </div>
                )}

                {s.cycle && (
                  <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                    {closed && (
                      <div className="flex items-start justify-between gap-3">
                        <dt className={cn(closed.overdue ? "text-negative" : closed.paid ? "text-muted" : "text-ink")}>
                          Fatura fechada
                          <span className="block text-xs text-muted">
                            {closed.paid ? "paga" : closed.overdue ? `venceu ${dm(closed.dueDate)}` : `vence ${dm(closed.dueDate)}`}
                          </span>
                        </dt>
                        <dd className={cn("tabular whitespace-nowrap font-medium", closed.paid && "text-muted line-through", closed.overdue && "text-negative")}>
                          {formatBRL(closed.amountCents)}
                          {closed.paid && <span className="sr-only"> (paga)</span>}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted">
                        Fatura aberta
                        <span className="block text-xs">fecha {dm(s.cycle.nextClosing)} · vence {dm(s.cycle.openDue)}</span>
                      </dt>
                      <dd className="tabular whitespace-nowrap">{formatBRL(s.openInvoiceCents ?? 0)}</dd>
                    </div>
                  </dl>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {s.owedCents > 0 && (
                    <Link href={payHref(c)} className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-accent px-3 text-sm font-medium text-accent-ink hover:brightness-110">
                      Pagar fatura
                    </Link>
                  )}
                  <Link
                    href={`/financas/lancamentos/novo?tipo=expense&de=${c.id}`}
                    className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-line-strong px-3 text-sm hover:bg-surface-2"
                  >
                    Lançar compra
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
