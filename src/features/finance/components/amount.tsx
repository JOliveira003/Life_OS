import { cn } from "@/lib/cn";
import { formatBRL } from "@/lib/domain/money";
import type { TransactionKind } from "@/types/database";

/** Valor com sinal e cor: receita em verde, despesa em texto normal, transferência discreta. */
export function Amount({ kind, cents, className }: { kind: TransactionKind; cents: number; className?: string }) {
  const sign = kind === "income" ? "+" : kind === "expense" ? "−" : "";
  return (
    <span
      className={cn(
        "tabular whitespace-nowrap",
        kind === "income" && "text-accent",
        kind === "transfer" && "text-muted",
        className,
      )}
    >
      {sign}
      {formatBRL(cents)}
    </span>
  );
}

/** Saldo: negativo em vermelho. */
export function Balance({ cents, className }: { cents: number; className?: string }) {
  return (
    <span className={cn("tabular whitespace-nowrap", cents < 0 && "text-negative", className)}>{formatBRL(cents)}</span>
  );
}
