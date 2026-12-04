import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { CalendarEvent } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

/** Eventos que podem ter ocorrências entre dois instantes (inclui séries que começaram antes). */
export async function listEventsBetween(from: Date, to: Date): Promise<CalendarEvent[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .lt("starts_at", to.toISOString())
    .or(`ends_at.gte."${from.toISOString()}",recur_freq.not.is.null`)
    .order("starts_at");
  if (error) fail("sua agenda", error);
  return data as CalendarEvent[];
}

export async function getEvent(id: string): Promise<CalendarEvent> {
  if (!UUID.test(id)) notFound();
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (error) fail("o compromisso", error);
  if (!data) notFound();
  return data as CalendarEvent;
}
