import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { payableNow } from "@/lib/domain/cards";
import { centsToInput, formatBRL } from "@/lib/domain/money";
import type { CardWithSummary } from "../cards";

/** Datas de fatura são sempre próximas: "17/12". */
const dm = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

function payHref(card: CardWithSummary, amount: number) {
  const q = new URLSearchParams({ tipo: "transfer", para: card.id, descricao: `Pagamento de fatura ${card.name}` });
  if (amount > 0) q.set("valor", centsToInput(amount));
  return `/financas/lancamentos/novo?${q}`;
}

export function CardsPanel({ cards }: { cards: CardWithSummary[] }) {
  const payables = cards.map((c) => payableNow(c.summary));
  const totalToPay = payables.reduce((s, p) => s + (p?.amountCents ?? 0), 0);
  const totalOwed = cards.reduce((s, c) => s + c.summary.owedCents, 0);

  return (
    <section aria-labelledby="cartoes" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="cartoes" className="text-base font-semibold">Cartões de crédito</h2>
          {cards.length > 0 && (
            <p className="text-sm text-muted">
              Faturas a pagar: <span className="tabular font-medium text-ink">{formatBRL(totalToPay)}</span>
              {totalOwed > totalToPay && <> · deve no total (com parcelas futuras): <span className="tabular">{formatBRL(totalOwed)}</span></>}
            </p>
          )}
        </div>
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
          Adicione seus cartões para lançar as compras e ver quanto pagar em cada um, e até quando.
        </Link>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {cards.map((c, i) => {
            const s = c.summary;
            const pay = payables[i];
            return (
              <article key={c.id} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <Link href={`/financas/cartoes/${c.id}`} className="flex min-w-0 items-center gap-2 hover:underline hover:underline-offset-4">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
                  <span className="truncate text-sm font-medium">{c.name}</span>
                </Link>

                {pay ? (
                  <>
                    <p className="mt-2 text-xs text-muted">{pay.kind === "closed" ? "Fatura fechada · a pagar" : "Fatura atual"}</p>
                    <p className="tabular text-2xl font-semibold">{formatBRL(pay.amountCents)}</p>
                    <p className={cn("text-sm", pay.overdue ? "font-medium text-negative" : "text-muted")}>
                      {pay.overdue ? `Venceu em ${dm(pay.dueDate)}` : `Pagar até ${dm(pay.dueDate)}`}
                      {pay.kind === "closed" && s.openInvoiceCents ? ` · próxima: ${formatBRL(s.openInvoiceCents)}` : ""}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-xs text-muted">Você deve</p>
                    <p className="tabular text-2xl font-semibold">{formatBRL(s.owedCents)}</p>
                    <p className="text-sm text-muted">Defina fechamento e vencimento para ver a fatura</p>
                  </>
                )}

                <div className="mt-3 space-y-1 text-xs text-muted">
                  {s.owedCents > (pay?.amountCents ?? 0) && <p className="tabular">Deve no total: {formatBRL(s.owedCents)}</p>}
                  {s.limitCents !== null && (
                    <>
                      <div className="h-1.5 rounded-full bg-surface-2" aria-hidden>
                        <div
                          className="h-1.5 rounded-full"
                          style={{
                            width: `${Math.max(s.usedPercent ?? 0, 1)}%`,
                            backgroundColor: (s.usedPercent ?? 0) >= 90 ? "var(--negative)" : (s.usedPercent ?? 0) >= 70 ? "var(--warning)" : c.color,
                          }}
                        />
                      </div>
                      <p className="tabular">Limite disponível {formatBRL(Math.max(0, s.availableCents!))} de {formatBRL(s.limitCents)}</p>
                    </>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/financas/cartoes/${c.id}#lancar`} className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-line-strong px-3 text-sm hover:bg-surface-2">
                    Lançar compra
                  </Link>
                  {s.owedCents > 0 && (
                    <Link href={payHref(c, pay?.amountCents ?? s.owedCents)} className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-accent px-3 text-sm font-medium text-accent-ink hover:brightness-110">
                      Pagar fatura
                    </Link>
                  )}
                  <Link href={`/financas/cartoes/${c.id}`} className="inline-flex h-9 items-center px-1 text-sm text-muted hover:text-ink">
                    Ver fatura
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
