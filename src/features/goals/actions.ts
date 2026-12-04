"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { todayIn } from "@/lib/domain/month";
import { contributionSchema, goalCreateSchema, goalUpdateSchema, milestoneSchema } from "./schemas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAVE_ERROR = "Não foi possível salvar agora. Tente de novo.";

function idFrom(formData: FormData, field = "id") {
  const v = formData.get(field);
  return typeof v === "string" && UUID.test(v) ? v : null;
}

function refresh(id?: string) {
  revalidatePath("/metas");
  if (id) revalidatePath(`/metas/${id}`);
  revalidatePath("/inicio");
}

export async function createGoal(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const values = textFields(formData, ["title", "category", "kind", "target", "monthlyPlan", "initialSaved", "deadline", "notes"]);
  const parsed = goalCreateSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const g = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .insert({
      title: g.title,
      category: g.category,
      kind: g.kind,
      deadline: g.deadline,
      notes: g.notes,
      ...(g.kind === "amount" ? { target_cents: g.target, monthly_plan_cents: g.monthlyPlan } : {}),
    })
    .select("id")
    .single();
  if (error) return { status: "error", message: SAVE_ERROR, values };

  if (g.kind === "amount" && g.initialSaved) {
    await supabase.from("goal_contributions").insert({
      goal_id: data.id,
      amount_cents: g.initialSaved,
      contributed_on: todayIn(profile.timezone),
      note: "Valor que já estava guardado",
    });
  }
  refresh();
  redirect(`/metas/${data.id}`);
}

export async function updateGoal(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  const values = textFields(formData, ["title", "category", "target", "monthlyPlan", "deadline", "notes", "kind"]);
  if (!id) return { status: "error", message: "Meta não encontrada.", values };
  const parsed = goalUpdateSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const g = parsed.data;
  if (values.kind === "amount" && !g.target) {
    return { status: "error", fieldErrors: { target: ["Informe o valor da meta."] }, values };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("goals")
    .update({
      title: g.title,
      category: g.category,
      deadline: g.deadline,
      notes: g.notes,
      ...(values.kind === "amount" ? { target_cents: g.target, monthly_plan_cents: g.monthlyPlan } : {}),
    })
    .eq("id", id);
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh(id);
  return { status: "success", message: "Meta salva.", values };
}

export async function setGoalCompleted(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const supabase = await createClient();
  await supabase
    .from("goals")
    .update({ completed_at: formData.get("done") === "1" ? new Date().toISOString() : null })
    .eq("id", id);
  refresh(id);
}

export async function deleteGoal(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Meta não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/metas");
}

export async function addContribution(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["goalId", "direction", "amount", "contributedOn", "note"]);
  const parsed = contributionSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const c = parsed.data;
  const amount = c.amount!; // obrigatório no schema (optional: false)
  const supabase = await createClient();
  const { error } = await supabase.from("goal_contributions").insert({
    goal_id: c.goalId,
    amount_cents: c.direction === "out" ? -amount : amount,
    contributed_on: c.contributedOn,
    note: c.note,
  });
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh(c.goalId);
  return { status: "success", values: { ...values, amount: "", note: "" }, nonce: crypto.randomUUID() };
}

export async function removeContribution(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  const goalId = idFrom(formData, "goalId");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("goal_contributions").delete().eq("id", id);
  refresh(goalId ?? undefined);
}

export async function addMilestone(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["goalId", "title"]);
  const parsed = milestoneSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("goal_milestones").insert({ goal_id: parsed.data.goalId, title: parsed.data.title });
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh(parsed.data.goalId);
  return { status: "success", values: { goalId: values.goalId, title: "" }, nonce: crypto.randomUUID() };
}

export async function toggleMilestone(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  const goalId = idFrom(formData, "goalId");
  if (!id) return;
  const supabase = await createClient();
  await supabase
    .from("goal_milestones")
    .update({ completed_at: formData.get("done") === "1" ? new Date().toISOString() : null })
    .eq("id", id);
  refresh(goalId ?? undefined);
}

export async function removeMilestone(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  const goalId = idFrom(formData, "goalId");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("goal_milestones").delete().eq("id", id);
  refresh(goalId ?? undefined);
}
