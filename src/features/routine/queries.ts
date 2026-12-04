import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { RoutineItem, RoutineLog } from "@/types/database";

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

export const listRoutineItems = cache(async (): Promise<RoutineItem[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("routine_items").select("*").order("time_of_day").order("created_at");
  if (error) fail("sua rotina", error);
  return data;
});

/** Registros de feito entre duas datas (inclusive). */
export async function listRoutineLogs(from: string, to: string): Promise<RoutineLog[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("routine_logs").select("*").gte("log_date", from).lte("log_date", to);
  if (error) fail("o histórico da rotina", error);
  return data;
}
