"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { isIsoDate } from "@/lib/domain/month";
import { weekdayOf, zonedToUtc } from "@/lib/domain/zoned";
import { eventSchema } from "./schemas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = ["id", "title", "description", "startDate", "startTime", "endDate", "endTime", "repeat", "interval", "until", "color", "reminder"];

function refresh() {
  revalidatePath("/agenda", "layout");
  revalidatePath("/inicio");
}

export async function saveEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const raw = textFields(formData, FIELDS);
  const weekdays = formData.getAll("weekdays").map(String);
  const allDay = formData.get("allDay") === "on";
  const values = { ...raw, weekdays: weekdays.join(","), allDay: allDay ? "on" : "" };
  const id = raw.id && UUID.test(raw.id) ? raw.id : null;

  const parsed = eventSchema.safeParse({ ...raw, allDay, weekdays, interval: raw.interval || "1" });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const e = parsed.data;
  const tz = profile.timezone;

  const startsAt = zonedToUtc(e.startDate, e.allDay ? "00:00" : e.startTime, tz);
  const endsAt = zonedToUtc(e.endDate, e.allDay ? "00:00" : e.endTime, tz);
  if (endsAt.getTime() - startsAt.getTime() > 62 * 86_400_000) {
    return { status: "error", fieldErrors: { endDate: ["Um compromisso pode durar no máximo 62 dias."] }, values };
  }
  const freq = e.repeat === "none" ? null : e.repeat;
  const row = {
    title: e.title,
    description: e.description,
    all_day: e.allDay,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    color: e.color,
    reminder_minutes: e.reminder,
    recur_freq: freq,
    recur_interval: freq ? e.interval : 1,
    recur_weekdays: freq === "weekly" ? [...new Set(e.weekdays.length ? e.weekdays : [weekdayOf(e.startDate)])].sort() : null,
    recur_until: freq ? e.until : null,
  };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("events").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("events").insert(row).select("id").single();
  if (error) return { status: "error", message: "Não foi possível salvar agora. Tente de novo.", values };
  if (!data) return { status: "error", message: "Compromisso não encontrado.", values };
  refresh();
  redirect(`/agenda?visao=dia&data=${e.startDate}`);
}

export async function deleteEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = formData.get("id");
  if (typeof id !== "string" || !UUID.test(id)) return { status: "error", message: "Compromisso não encontrado." };
  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/agenda");
}

/** Remove só uma ocorrência de uma série (adiciona a data às exceções). */
export async function deleteOccurrence(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = formData.get("id");
  const date = formData.get("date");
  if (typeof id !== "string" || !UUID.test(id) || !isIsoDate(date)) return { status: "error", message: "Ocorrência inválida." };
  const supabase = await createClient();
  const { data: ev, error } = await supabase.from("events").select("exdates").eq("id", id).maybeSingle();
  if (error || !ev) return { status: "error", message: "Compromisso não encontrado." };
  const { error: upErr } = await supabase
    .from("events")
    .update({ exdates: [...new Set([...ev.exdates, date])].sort() })
    .eq("id", id);
  if (upErr) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect(`/agenda?visao=dia&data=${date}`);
}
