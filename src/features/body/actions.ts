"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { DEFAULT_METRICS, parseDecimal } from "@/lib/domain/body";
import { isIsoDate, todayIn } from "@/lib/domain/month";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAVE_ERROR = "Não foi possível salvar agora. Tente de novo.";

function refresh() {
  revalidatePath("/corpo", "layout");
  revalidatePath("/inicio");
}

// ---------------------------------------------------------------------------
// Medidas
// ---------------------------------------------------------------------------
export async function addDefaultMetrics() {
  await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase.from("body_metrics").select("name").is("archived_at", null);
  const have = new Set((existing ?? []).map((m) => m.name.trim().toLowerCase()));
  const rows = DEFAULT_METRICS.map((m, i) => ({ ...m, position: i })).filter((m) => !have.has(m.name.toLowerCase()));
  if (rows.length) await supabase.from("body_metrics").insert(rows);
  refresh();
}

const metricSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome à medida.").max(40, "Use no máximo 40 caracteres."),
  unit: z.string().trim().min(1, "Informe a unidade (ex.: cm, kg, %).").max(10, "Use no máximo 10 caracteres."),
});

export async function saveMetric(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["id", "name", "unit"]);
  const parsed = metricSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const supabase = await createClient();
  const id = UUID.test(values.id) ? values.id : null;
  const { error } = id
    ? await supabase.from("body_metrics").update(parsed.data).eq("id", id)
    : await supabase.from("body_metrics").insert({ ...parsed.data, position: 100 });
  if (error) {
    return error.code === "23505"
      ? { status: "error", fieldErrors: { name: ["Você já tem uma medida com esse nome."] }, values }
      : { status: "error", message: SAVE_ERROR, values };
  }
  refresh();
  if (id) return { status: "success", message: "Medida salva.", values };
  return { status: "success", message: `Medida “${parsed.data.name}” criada.`, values: { name: "", unit: "" }, nonce: crypto.randomUUID() };
}

export async function setMetricArchived(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  await supabase.from("body_metrics").update({ archived_at: formData.get("archive") === "1" ? new Date().toISOString() : null }).eq("id", id);
  refresh();
}

export async function deleteMetric(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { status: "error", message: "Medida não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("body_metrics").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/corpo/medidas");
}

// ---------------------------------------------------------------------------
// Registros (várias medidas de um dia, de uma vez)
// ---------------------------------------------------------------------------
export async function saveBodyEntries(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const date = String(formData.get("date") ?? "");
  const values: Record<string, string> = { date };
  const fieldErrors: Record<string, string[]> = {};
  const rows: { metric_id: string; measured_on: string; value: number }[] = [];

  if (!isIsoDate(date)) fieldErrors.date = ["Informe uma data válida."];
  else if (date > todayIn(profile.timezone)) fieldErrors.date = ["A data não pode ser no futuro."];

  for (const [key, raw] of formData.entries()) {
    if (!key.startsWith("m_") || typeof raw !== "string") continue;
    const metricId = key.slice(2);
    if (!UUID.test(metricId)) continue;
    values[key] = raw;
    if (raw.trim() === "") continue;
    const n = parseDecimal(raw);
    if (n === null) fieldErrors[key] = ["Use um número, ex.: 72,4"];
    else rows.push({ metric_id: metricId, measured_on: date, value: n });
  }
  if (Object.keys(fieldErrors).length) return { status: "error", fieldErrors, values };
  if (rows.length === 0) return { status: "error", message: "Preencha pelo menos uma medida.", values };

  const supabase = await createClient();
  const { error } = await supabase.from("body_entries").upsert(rows, { onConflict: "metric_id,measured_on" });
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh();
  return {
    status: "success",
    message: `${rows.length} ${rows.length === 1 ? "medida registrada" : "medidas registradas"}.`,
    values: { date },
    nonce: crypto.randomUUID(),
  };
}

export async function deleteBodyEntry(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  await supabase.from("body_entries").delete().eq("id", id);
  refresh();
}

// ---------------------------------------------------------------------------
// Plano alimentar
// ---------------------------------------------------------------------------
const mealSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome à refeição.").max(60, "Use no máximo 60 caracteres."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário, ex.: 07:30"),
  description: z.string().max(1000, "Use no máximo 1000 caracteres."),
  weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Escolha pelo menos um dia."),
});

export async function saveMealItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const raw = textFields(formData, ["id", "title", "time", "description"]);
  const weekdays = formData.getAll("weekdays").map(String);
  const values = { ...raw, weekdays: weekdays.join(","), active: formData.get("active") === "on" ? "on" : "" };
  const parsed = mealSchema.safeParse({ ...raw, weekdays });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const id = UUID.test(raw.id) ? raw.id : null;
  const row = {
    title: parsed.data.title,
    time_of_day: parsed.data.time,
    description: parsed.data.description,
    weekdays: [...new Set(parsed.data.weekdays)].sort(),
    active: id ? formData.get("active") === "on" : true,
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("meal_plan_items").update(row).eq("id", id) : await supabase.from("meal_plan_items").insert(row);
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh();
  redirect("/corpo/plano");
}

export async function deleteMealItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { status: "error", message: "Refeição não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("meal_plan_items").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/corpo/plano");
}

/** Marca como foi a refeição no dia: seguiu, em parte, pulou — ou limpa. */
export async function setMealStatus(formData: FormData) {
  const profile = await requireProfile();
  const itemId = String(formData.get("itemId") ?? "");
  const date = formData.get("date");
  const status = String(formData.get("status") ?? "");
  if (!UUID.test(itemId) || !isIsoDate(date) || date > todayIn(profile.timezone)) return;
  const supabase = await createClient();
  if (status === "clear") {
    await supabase.from("meal_logs").delete().eq("item_id", itemId).eq("log_date", date);
  } else if (status === "followed" || status === "partial" || status === "skipped") {
    await supabase.from("meal_logs").upsert({ item_id: itemId, log_date: date, status }, { onConflict: "item_id,log_date" });
  }
  refresh();
}
