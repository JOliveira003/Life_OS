import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, RotateCcw, X } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { getGoalDetail } from "@/features/goals/queries";
import { deleteGoal, removeContribution, removeMilestone, setGoalCompleted, toggleMilestone } from "@/features/goals/actions";
import { ContributionForm, EditGoalForm, MilestoneForm } from "@/features/goals/components/goal-forms";
import { goalProgressText } from "@/features/goals/components/goal-card";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { amountGoalProgress, goalCategoryLabel } from "@/lib/domain/goals";
import { centsToInput, formatBRL } from "@/lib/domain/money";
import { monthLabel, shortDate, todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Meta" };

export default function GoalPage({ params }: PageProps<"/metas/[id]">) {
  return (
    <div className="max-w-3xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <GoalDetail params={params} />
      </Suspense>
    </div>
  );
}

async function GoalDetail({ params }: { params: PageProps<"/metas/[id]">["params"] }) {
  const { id } = await params;
  const [profile, { goal, contributions, milestones }] = await Promise.all([requireProfile(), getGoalDetail(id)]);
  const today = todayIn(profile.timezone);
  const saved = contributions.reduce((s, c) => s + c.amount_cents, 0);
  const summary = { ...goal, savedCents: saved, milestonesDone: milestones.filter((m) => m.completed_at).length, milestonesTotal: milestones.length };
  const t = goalProgressText(summary, today);
  const p = goal.kind === "amount"
    ? amountGoalProgress({ targetCents: goal.target_cents!, savedCents: saved, deadline: goal.deadline, monthlyPlanCents: goal.monthly_plan_cents, today })
    : null;
  const done = Boolean(goal.completed_at);
  const reached = goal.kind === "amount" ? p!.remainingCents === 0 : milestones.length > 0 && summary.milestonesDone === milestones.length;

  return (
    <>
      <div>
        <Link href="/metas" className="text-sm text-muted hover:text-ink">← Metas</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{goal.title}</h1>
        <p className="text-sm text-muted">
          {goalCategoryLabel(goal.category)}
          {goal.deadline && ` · prazo ${shortDate(goal.deadline, Number(today.slice(0, 4)))}`}
          {done && " · concluída"}
        </p>
      </div>

      <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
        <div className="flex items-end justify-between gap-3">
          <p className="tabular text-lg font-semibold">{t.line}</p>
          <p className="tabular text-2xl font-semibold">{done ? 100 : t.percent}%</p>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-surface-2" aria-hidden>
          <div className="h-2.5 rounded-full bg-accent" style={{ width: `${done ? 100 : Math.max(t.percent, 2)}%` }} />
        </div>
        {p && !done && (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Falta</dt><dd className="tabular font-medium">{formatBRL(p.remainingCents)}</dd></div>
            <div>
              <dt className="text-muted">Para chegar no prazo</dt>
              <dd className="tabular font-medium">
                {p.neededPerMonthCents ? `${formatBRL(p.neededPerMonthCents)}/mês` : p.overdue ? "Prazo vencido" : goal.deadline ? "—" : "Sem prazo"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">No ritmo planejado</dt>
              <dd className={cn("font-medium", p.onTrack === false && "text-warning")}>
                {p.projectedMonth ? `chega em ${monthLabel(p.projectedMonth)}` : goal.monthly_plan_cents ? "—" : "Sem aporte mensal"}
              </dd>
            </div>
          </dl>
        )}
        {(reached || done) && (
          <form action={setGoalCompleted} className="mt-4">
            <input type="hidden" name="id" value={goal.id} />
            <input type="hidden" name="done" value={done ? "0" : "1"} />
            <Button type="submit" variant={done ? "secondary" : "primary"}>
              {done ? <RotateCcw className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
              {done ? "Reabrir meta" : "Marcar meta como concluída"}
            </Button>
          </form>
        )}
      </section>

      {goal.kind === "amount" ? (
        <section aria-labelledby="aportes" className="grid gap-6 md:grid-cols-[1fr_300px]">
          <div className="space-y-3">
            <h2 id="aportes" className="text-base font-semibold">Histórico</h2>
            {contributions.length === 0 ? (
              <p className="text-sm text-muted">Nenhum aporte ainda.</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
                {contributions.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="tabular w-14 text-xs text-muted">{shortDate(c.contributed_on, Number(today.slice(0, 4)))}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{c.note || (c.amount_cents > 0 ? "Aporte" : "Retirada")}</span>
                    <span className={cn("tabular text-sm font-medium", c.amount_cents > 0 ? "text-accent" : "text-negative")}>
                      {c.amount_cents > 0 ? "+" : "−"}{formatBRL(Math.abs(c.amount_cents))}
                    </span>
                    <form action={removeContribution}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="goalId" value={goal.id} />
                      <button type="submit" className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-negative" aria-label="Remover registro">
                        <X className="size-4" aria-hidden />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!done && <ContributionForm goalId={goal.id} today={today} />}
        </section>
      ) : (
        <section aria-labelledby="etapas" className="space-y-3">
          <h2 id="etapas" className="text-base font-semibold">Etapas</h2>
          {milestones.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              {milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                  <form action={toggleMilestone}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="goalId" value={goal.id} />
                    <input type="hidden" name="done" value={m.completed_at ? "0" : "1"} />
                    <button
                      type="submit"
                      role="checkbox"
                      aria-checked={Boolean(m.completed_at)}
                      aria-label={m.completed_at ? `Reabrir: ${m.title}` : `Concluir: ${m.title}`}
                      className={cn("grid size-5 place-items-center rounded-full border-2", m.completed_at ? "border-accent bg-accent text-accent-ink" : "border-line-strong hover:border-accent")}
                    >
                      {m.completed_at && <CheckCircle2 className="size-3" aria-hidden />}
                    </button>
                  </form>
                  <span className={cn("flex-1 text-sm", m.completed_at && "text-muted line-through")}>{m.title}</span>
                  <form action={removeMilestone}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="goalId" value={goal.id} />
                    <button type="submit" className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-negative" aria-label={`Remover etapa: ${m.title}`}>
                      <X className="size-4" aria-hidden />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <MilestoneForm goalId={goal.id} />
        </section>
      )}

      <details className="rounded-[var(--radius-card)] border border-line bg-surface">
        <summary className="cursor-pointer px-5 py-4 text-sm font-medium">Editar meta</summary>
        <div className="border-t border-line p-5">
          <EditGoalForm
            defaults={{
              id: goal.id,
              kind: goal.kind,
              title: goal.title,
              category: goal.category,
              target: goal.target_cents ? centsToInput(goal.target_cents) : "",
              monthlyPlan: goal.monthly_plan_cents ? centsToInput(goal.monthly_plan_cents) : "",
              deadline: goal.deadline ?? "",
              notes: goal.notes,
            }}
          />
        </div>
      </details>

      {goal.notes.trim() && <p className="whitespace-pre-wrap text-sm text-muted">{goal.notes}</p>}

      <div className="border-t border-line pt-6">
        <ConfirmDelete action={deleteGoal} id={goal.id} label="Excluir meta" />
      </div>
    </>
  );
}
