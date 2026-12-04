import "server-only";
import { summarizeCard, type CardSummary } from "@/lib/domain/cards";
import { shiftMonth } from "@/lib/domain/month";
import { listCardMoves, type AccountWithBalance } from "./queries";

export type CardWithSummary = AccountWithBalance & { summary: CardSummary };

/** Resumo de cada cartão ativo: dívida, faturas fechada/aberta e limite. */
export async function cardSummaries(accounts: AccountWithBalance[], today: string): Promise<CardWithSummary[]> {
  const cards = accounts.filter((a) => a.type === "credit_card" && !a.archived_at);
  // Três meses para trás cobrem a fatura fechada mais antiga que ainda mostramos.
  const since = `${shiftMonth(today.slice(0, 7), -3)}-01`;
  const moves = await listCardMoves(cards.map((c) => c.id), since);
  return cards.map((c) => ({
    ...c,
    summary: summarizeCard({
      cardId: c.id,
      balanceCents: c.balance_cents,
      limitCents: c.credit_limit_cents,
      closingDay: c.closing_day,
      dueDay: c.due_day,
      moves,
      today,
    }),
  }));
}
