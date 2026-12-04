import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { amountGoalProgress, goalCategoryLabel } from "@/lib/domain/goals";
import { formatBRL } from "@/lib/domain/money";
import { monthLabel } from "@/lib/domain/month";
import type { GoalSummary } from "../queries";

export function goalProgressText(g: GoalSummary, today: string) {
  if (g.kind === "milestones") {
    const pct = g.milestonesTotal ? Math.round((g.milestonesDone / g.milestonesTotal) * 100) : 0;
    return { percent: pct, line: g.milestonesTotal ? `${g.milestonesDone} de ${g.milestonesTotal} etapas` : "Nenhuma etapa ainda", hint: null as string | null, warn: false };
  }
  const p = amountGoalProgress({ targetCents: g.target_cents!, savedCents: g.savedCents, deadline: g.deadline, monthlyPlanCents: g.monthly_plan_cents, today });
  const line = `${formatBRL(Math.max(0, p.savedCents))} de ${formatBRL(g.target_cents!)}`;
  let hint: string | null = null;
  let warn = false;
  if (p.remainingCents === 0) hint = "Valor atingido!";
  else if (p.overdue) {
    hint = `Prazo vencido · faltam ${formatBRL(p.remainingCents)}`;
    warn = true;
  } else if (p.neededPerMonthCents) {
    hint = `Guarde ${formatBRL(p.neededPerMonthCents)}/mês para chegar no prazo`;
    if (p.onTrack === false) warn = true;
  } else if (p.projectedMonth) hint = `No ritmo planejado, chega em ${monthLabel(p.projectedMonth)}`;
  else hint = `Faltam ${formatBRL(p.remainingCents)}`;
  return { percent: p.percent, line, hint, warn };
}

export function GoalCard({ goal, today }: { goal: GoalSummary; today: string }) {
  const t = goalProgressText(goal, today);
  const done = Boolean(goal.completed_at);
  return (
    <Link href={`/metas/${goal.id}`} className="block rounded-[var(--radius-card)] border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{goal.title}</p>
          <p className="text-xs text-muted">{goalCategoryLabel(goal.category)}</p>
        </div>
        {done ? (
          <CheckCircle2 className="size-5 shrink-0 text-accent" aria-label="Concluída" />
        ) : (
          <span className="tabular text-sm font-semibold">{t.percent}%</span>
        )}
      </div>
      <div className="mt-3 h-2 rounded-full bg-surface-2" aria-hidden>
        <div className="h-2 rounded-full bg-accent" style={{ width: `${done ? 100 : Math.max(t.percent, 2)}%` }} />
      </div>
      <p className="tabular mt-2 text-sm">{t.line}</p>
      {t.hint && !done && <p className={cn("mt-0.5 text-xs", t.warn ? "text-warning" : "text-muted")}>{t.hint}</p>}
    </Link>
  );
}
