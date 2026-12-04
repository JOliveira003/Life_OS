import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { BodyEntry, BodyMetric, MealLog, MealPlanItem } from "@/types/database";

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

export const listMetrics = cache(async (): Promise<BodyMetric[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("body_metrics").select("*").order("position").order("created_at");
  if (error) fail("suas medidas", error);
  return data;
});

/** Registros de medidas (numeric chega como número ou texto: normaliza). */
export const listBodyEntries = cache(async (): Promise<BodyEntry[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("body_entries").select("*").order("measured_on");
  if (error) fail("seus registros", error);
  return data.map((e) => ({ ...e, value: Number(e.value) }));
});

export const listMealPlan = cache(async (): Promise<MealPlanItem[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("meal_plan_items").select("*").order("time_of_day").order("created_at");
  if (error) fail("seu plano alimentar", error);
  return data;
});

export async function listMealLogs(from: string, to: string): Promise<MealLog[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("meal_logs").select("*").gte("log_date", from).lte("log_date", to);
  if (error) fail("o registro das refeições", error);
  return data as MealLog[];
}
