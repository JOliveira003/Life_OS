import { daysBetween } from "./zoned";
import { shiftMonth } from "./month";

export const GOAL_CATEGORIES = [
  { value: "financial", label: "Financeira" },
  { value: "purchase", label: "Compra" },
  { value: "travel", label: "Viagem" },
  { value: "professional", label: "Profissional" },
  { value: "study", label: "Estudos" },
  { value: "health", label: "Saúde e bem-estar" },
  { value: "personal", label: "Pessoal" },
] as const;

export type GoalCategory = (typeof GOAL_CATEGORIES)[number]["value"];

export const goalCategoryLabel = (c: string) => GOAL_CATEGORIES.find((x) => x.value === c)?.label ?? c;

/** Meses que faltam até o prazo, contando o mês atual (mínimo 1). */
export function monthsUntil(today: string, deadline: string): number {
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  const [dy, dm, dd] = deadline.split("-").map(Number) as [number, number, number];
  let months = (dy - ty) * 12 + (dm - tm);
  if (dd >= td) months += 1;
  return Math.max(1, months);
}

export type AmountGoalProgress = {
  savedCents: number;
  remainingCents: number;
  percent: number;
  /** Quanto guardar por mês para chegar no prazo (se houver prazo e faltar algo). */
  neededPerMonthCents: number | null;
  monthsLeft: number | null;
  overdue: boolean;
  /** Mês ("AAAA-MM") em que chega lá mantendo o aporte mensal planejado. */
  projectedMonth: string | null;
  /** Com o aporte planejado, chega até o prazo? */
  onTrack: boolean | null;
};

export function amountGoalProgress(args: {
  targetCents: number;
  savedCents: number;
  deadline: string | null;
  monthlyPlanCents: number | null;
  today: string;
}): AmountGoalProgress {
  const { targetCents, savedCents, deadline, monthlyPlanCents, today } = args;
  const remaining = Math.max(0, targetCents - savedCents);
  const percent = targetCents > 0 ? Math.min(100, Math.floor((Math.max(0, savedCents) / targetCents) * 100)) : 0;
  const overdue = Boolean(deadline && remaining > 0 && daysBetween(today, deadline) < 0);
  const monthsLeft = deadline && !overdue ? monthsUntil(today, deadline) : null;
  const neededPerMonthCents = remaining > 0 && monthsLeft ? Math.ceil(remaining / monthsLeft) : null;

  let projectedMonth: string | null = null;
  let onTrack: boolean | null = null;
  if (remaining > 0 && monthlyPlanCents) {
    const monthsNeeded = Math.ceil(remaining / monthlyPlanCents);
    projectedMonth = shiftMonth(today.slice(0, 7), monthsNeeded - 1);
    if (deadline) onTrack = projectedMonth <= deadline.slice(0, 7);
  }

  return { savedCents, remainingCents: remaining, percent, neededPerMonthCents, monthsLeft, overdue, projectedMonth, onTrack };
}
