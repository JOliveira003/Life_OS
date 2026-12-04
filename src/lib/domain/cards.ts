/**
 * Regras de cartão de crédito.
 *
 * Convenção (a mesma da maioria dos bancos): a fatura "fecha" no dia de fechamento.
 * Compras feitas ANTES desse dia entram na fatura que fecha; compras no próprio dia
 * de fechamento ou depois já vão para a fatura seguinte.
 * Meses sem o dia (ex.: 31 em fevereiro) usam o último dia do mês.
 */

function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function dateIn(y: number, m: number, day: number): string {
  // m pode sair de 1..12: normaliza ano/mês.
  const total = y * 12 + (m - 1);
  const yy = Math.floor(total / 12);
  const mm = (total % 12) + 1;
  const d = Math.min(day, daysInMonth(yy, mm));
  return `${yy}-${String(mm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Vencimento da fatura que fecha numa data: mesmo mês se o dia de vencimento vem depois do fechamento; senão, mês seguinte. */
export function dueDateFor(closingDate: string, closingDay: number, dueDay: number): string {
  const [y, m] = closingDate.split("-").map(Number) as [number, number];
  return dateIn(y, dueDay > closingDay ? m : m + 1, dueDay);
}

export type CardCycle = {
  /** Data em que a fatura anterior fechou. */
  lastClosing: string;
  /** Data em que a fatura atual (aberta) vai fechar. */
  nextClosing: string;
  /** Fechamento antes do último (início da fatura fechada). */
  previousClosing: string;
  /** Vencimento da fatura fechada mais recente. */
  closedDue: string;
  /** Vencimento da fatura aberta. */
  openDue: string;
};

export function cardCycle(today: string, closingDay: number, dueDay: number): CardCycle {
  const [y, m] = today.split("-").map(Number) as [number, number];
  const thisMonthClosing = dateIn(y, m, closingDay);
  const [lastClosing, nextClosing, previousClosing] =
    today < thisMonthClosing
      ? [dateIn(y, m - 1, closingDay), thisMonthClosing, dateIn(y, m - 2, closingDay)]
      : [thisMonthClosing, dateIn(y, m + 1, closingDay), dateIn(y, m - 1, closingDay)];
  return {
    lastClosing,
    nextClosing,
    previousClosing,
    closedDue: dueDateFor(lastClosing, closingDay, dueDay),
    openDue: dueDateFor(nextClosing, closingDay, dueDay),
  };
}

type CardMove = { kind: "income" | "expense" | "transfer"; status: "paid" | "pending"; amount_cents: number; occurred_on: string; account_id: string; to_account_id: string | null };

/** Compras líquidas (despesas − estornos) feitas no cartão num intervalo [from, to). */
export function purchasesBetween(cardId: string, moves: CardMove[], from: string, to: string): number {
  let total = 0;
  for (const t of moves) {
    if (t.account_id !== cardId || t.occurred_on < from || t.occurred_on >= to) continue;
    if (t.kind === "expense") total += t.amount_cents;
    else if (t.kind === "income") total -= t.amount_cents; // estorno/crédito no cartão
  }
  return total;
}

/** Pagamentos feitos ao cartão (transferências para ele) a partir de uma data. */
export function paymentsSince(cardId: string, moves: CardMove[], from: string): number {
  let total = 0;
  for (const t of moves) {
    if (t.kind === "transfer" && t.to_account_id === cardId && t.status === "paid" && t.occurred_on >= from) total += t.amount_cents;
  }
  return total;
}

export type CardSummary = {
  /** Quanto se deve no cartão agora (0 se estiver quitado ou com crédito). */
  owedCents: number;
  /** Crédito a favor (pagou a mais / estorno). */
  creditCents: number;
  limitCents: number | null;
  availableCents: number | null;
  usedPercent: number | null;
  cycle: CardCycle | null;
  /** Compras da fatura aberta (ainda não fechou). */
  openInvoiceCents: number | null;
  /** Fatura que já fechou e ainda não venceu (ou venceu há pouco). */
  closedInvoice: { amountCents: number; dueDate: string; paid: boolean; overdue: boolean } | null;
};

export function summarizeCard(args: {
  cardId: string;
  balanceCents: number;
  limitCents: number | null;
  closingDay: number | null;
  dueDay: number | null;
  moves: CardMove[];
  today: string;
}): CardSummary {
  const { cardId, balanceCents, limitCents, closingDay, dueDay, moves, today } = args;
  const owed = Math.max(0, -balanceCents);
  const credit = Math.max(0, balanceCents);
  const available = limitCents !== null ? limitCents - owed : null;
  const usedPercent = limitCents ? Math.min(100, Math.round((owed / limitCents) * 100)) : null;

  if (!closingDay || !dueDay) {
    return { owedCents: owed, creditCents: credit, limitCents, availableCents: available, usedPercent, cycle: null, openInvoiceCents: null, closedInvoice: null };
  }

  const cycle = cardCycle(today, closingDay, dueDay);
  const openInvoice = Math.max(0, purchasesBetween(cardId, moves, cycle.lastClosing, cycle.nextClosing));
  const closedAmount = purchasesBetween(cardId, moves, cycle.previousClosing, cycle.lastClosing);
  // Mostra a fatura fechada até 5 dias depois do vencimento (para lembrar se ficou sem pagar).
  const showClosed = closedAmount > 0 && today <= addDaysIso(cycle.closedDue, 5);
  const paid = paymentsSince(cardId, moves, cycle.lastClosing) >= closedAmount || owed <= openInvoice;

  return {
    owedCents: owed,
    creditCents: credit,
    limitCents,
    availableCents: available,
    usedPercent,
    cycle,
    openInvoiceCents: openInvoice,
    closedInvoice: showClosed
      ? { amountCents: closedAmount, dueDate: cycle.closedDue, paid, overdue: !paid && today > cycle.closedDue }
      : null,
  };
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
