"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { isIsoDate, todayIn } from "@/lib/domain/month";
import { routineItemSchema } from "./schemas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refresh() {
  revalidatePath("/rotina", "layout");
  revalidatePath("/inicio");
}

export async function saveRoutineItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const raw = textFields(formData, ["id", "title", "time", "duration"]);
  const weekdays = formData.getAll("weekdays").map(String);
  const values = { ...raw, weekdays: weekdays.join(","), active: formData.get("active") === "on" ? "on" : "" };
  const id = raw.id && UUID.test(raw.id) ? raw.id : null;

  const parsed = routineItemSchema.safeParse({ ...raw, weekdays, active: formData.get("active") === "on" || !raw.id });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const row = {
    title: parsed.data.title,
    time_of_day: parsed.data.time,
    duration_min: parsed.data.duration,
    weekdays: [...new Set(parsed.data.weekdays)].sort(),
    active: parsed.data.active,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("routine_items").update(row).eq("id", id)
    : await supabase.from("routine_items").insert(row);
  if (error) return { status: "error", message: "Não foi possível salvar agora. Tente de novo.", values };
  refresh();
  redirect("/rotina");
}

/** Marca/desmarca um item como feito num dia (hoje ou dias anteriores). */
export async function setRoutineDone(formData: FormData) {
  const profile = await requireProfile();
  const itemId = formData.get("itemId");
  const date = formData.get("date");
  if (typeof itemId !== "string" || !UUID.test(itemId) || !isIsoDate(date)) return;
  if (date > todayIn(profile.timezone)) return; // não dá para marcar o futuro
  const supabase = await createClient();
  if (formData.get("done") === "1") {
    await supabase.from("routine_logs").upsert({ item_id: itemId, log_date: date }, { onConflict: "item_id,log_date", ignoreDuplicates: true });
  } else {
    await supabase.from("routine_logs").delete().eq("item_id", itemId).eq("log_date", date);
  }
  refresh();
}

export async function deleteRoutineItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = formData.get("id");
  if (typeof id !== "string" || !UUID.test(id)) return { status: "error", message: "Item não encontrado." };
  const supabase = await createClient();
  const { error } = await supabase.from("routine_items").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/rotina");
}

/** Cria a rotina de exemplo do documento do projeto (dias úteis). Só se a pessoa pedir. */
export async function addExampleRoutine() {
  await requireUser();
  const supabase = await createClient();
  const weekdays = [1, 2, 3, 4, 5];
  await supabase.from("routine_items").insert([
    { title: "Acordar", time_of_day: "06:30", weekdays },
    { title: "Exercícios", time_of_day: "07:00", duration_min: 45, weekdays },
    { title: "Trabalho", time_of_day: "08:00", duration_min: 240, weekdays },
    { title: "Almoço", time_of_day: "12:00", duration_min: 60, weekdays },
    { title: "Atividades", time_of_day: "14:00", duration_min: 240, weekdays },
    { title: "Estudos", time_of_day: "19:00", duration_min: 90, weekdays },
    { title: "Descanso", time_of_day: "22:30", weekdays },
  ]);
  refresh();
}
