import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { Goal, GoalContribution, GoalMilestone } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

export type GoalSummary = Goal & { savedCents: number; milestonesDone: number; milestonesTotal: number };

export const listGoals = cache(async (): Promise<GoalSummary[]> => {
  await requireUser();
  const supabase = await createClient();
  const [goals, contributions, milestones] = await Promise.all([
    supabase.from("goals").select("*").order("completed_at", { nullsFirst: true }).order("deadline", { nullsFirst: false }).order("created_at"),
    supabase.from("goal_contributions").select("goal_id, amount_cents"),
    supabase.from("goal_milestones").select("goal_id, completed_at"),
  ]);
  if (goals.error) fail("suas metas", goals.error);
  if (contributions.error) fail("os aportes", contributions.error);
  if (milestones.error) fail("as etapas", milestones.error);
  const saved = new Map<string, number>();
  for (const c of contributions.data) saved.set(c.goal_id, (saved.get(c.goal_id) ?? 0) + c.amount_cents);
  const steps = new Map<string, { done: number; total: number }>();
  for (const m of milestones.data) {
    const s = steps.get(m.goal_id) ?? { done: 0, total: 0 };
    s.total++;
    if (m.completed_at) s.done++;
    steps.set(m.goal_id, s);
  }
  return (goals.data as Goal[]).map((g) => ({
    ...g,
    savedCents: saved.get(g.id) ?? 0,
    milestonesDone: steps.get(g.id)?.done ?? 0,
    milestonesTotal: steps.get(g.id)?.total ?? 0,
  }));
});

export async function getGoalDetail(id: string): Promise<{ goal: Goal; contributions: GoalContribution[]; milestones: GoalMilestone[] }> {
  if (!UUID.test(id)) notFound();
  await requireUser();
  const supabase = await createClient();
  const [goal, contributions, milestones] = await Promise.all([
    supabase.from("goals").select("*").eq("id", id).maybeSingle(),
    supabase.from("goal_contributions").select("*").eq("goal_id", id).order("contributed_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("goal_milestones").select("*").eq("goal_id", id).order("created_at"),
  ]);
  if (goal.error) fail("a meta", goal.error);
  if (!goal.data) notFound();
  if (contributions.error) fail("os aportes", contributions.error);
  if (milestones.error) fail("as etapas", milestones.error);
  return { goal: goal.data as Goal, contributions: contributions.data, milestones: milestones.data };
}
