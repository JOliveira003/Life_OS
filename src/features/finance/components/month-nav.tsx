import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/domain/month";

export function MonthNav({ month, hrefFor }: { month: string; hrefFor: (month: string) => string }) {
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const btn =
    "grid size-9 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface text-muted hover:text-ink";
  return (
    <div className="flex items-center gap-2">
      <Link href={hrefFor(prev)} className={btn} aria-label={`Mês anterior: ${monthLabel(prev)}`}>
        <ChevronLeft className="size-4" aria-hidden />
      </Link>
      <span className="min-w-36 text-center text-sm font-medium capitalize">{monthLabel(month)}</span>
      <Link href={hrefFor(next)} className={btn} aria-label={`Próximo mês: ${monthLabel(next)}`}>
        <ChevronRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
