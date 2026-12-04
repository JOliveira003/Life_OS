"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { listSchema, quickTaskSchema, subtaskSchema, taskSchema } from "./schemas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAVE_ERROR = "Não foi possível salvar agora. Tente de novo.";

function idFrom(formData: FormData, field = "id"): string | null {
  const v = formData.get(field);
  return typeof v === "string" && UUID.test(v) ? v : null;
}

function refresh() {
  revalidatePath("/tarefas", "layout");
  revalidatePath("/inicio");
}

export async function createQuickTask(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["title", "listId", "dueDate", "priority"]);
  const parsed = quickTaskSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    title: parsed.data.title,
    list_id: parsed.data.listId,
    due_date: parsed.data.dueDate,
    priority: parsed.data.priority,
  });
  if (error) return { status: "error", message: error.code === "23503" ? "Essa lista não existe mais." : SAVE_ERROR, values };

  refresh();
  // Mantém lista, data e prioridade para lançar várias seguidas.
  return { status: "success", values: { ...values, title: "" }, nonce: crypto.randomUUID() };
}

export async function updateTask(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  const values = textFields(formData, ["title", "notes", "listId", "dueDate", "priority"]);
  if (!id) return { status: "error", message: "Tarefa não encontrada.", values };
  const parsed = taskSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      notes: parsed.data.notes,
      list_id: parsed.data.listId,
      due_date: parsed.data.dueDate,
      priority: parsed.data.priority,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { status: "error", message: SAVE_ERROR, values };
  if (!data) return { status: "error", message: "Tarefa não encontrada.", values };

  refresh();
  return { status: "success", message: "Alterações salvas.", values };
}

/** Concluir uma tarefa conclui também as subtarefas abertas; reabrir mexe só nela. */
export async function setTaskDone(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const done = formData.get("done") === "1";
  const supabase = await createClient();
  const now = new Date().toISOString();
  if (done) {
    await supabase.from("tasks").update({ completed_at: now }).eq("id", id);
    await supabase.from("tasks").update({ completed_at: now }).eq("parent_id", id).is("completed_at", null);
  } else {
    await supabase.from("tasks").update({ completed_at: null }).eq("id", id);
  }
  refresh();
}

export async function deleteTask(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Tarefa não encontrada." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("parent_id").maybeSingle();
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect(data?.parent_id ? `/tarefas/${data.parent_id}` : "/tarefas");
}

export async function addSubtask(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["parentId", "title"]);
  const parsed = subtaskSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({ title: parsed.data.title, parent_id: parsed.data.parentId });
  if (error) return { status: "error", message: SAVE_ERROR, values };
  refresh();
  return { status: "success", values: { parentId: values.parentId, title: "" }, nonce: crypto.randomUUID() };
}

export async function removeSubtask(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", id).not("parent_id", "is", null);
  refresh();
}

// ---------------------------------------------------------------------------
// Listas
// ---------------------------------------------------------------------------
export async function createList(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["name", "color"]);
  const parsed = listSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_lists").insert(parsed.data).select("id").single();
  if (error) {
    return error.code === "23505"
      ? { status: "error", fieldErrors: { name: ["Você já tem uma lista com esse nome."] }, values }
      : { status: "error", message: SAVE_ERROR, values };
  }
  refresh();
  redirect(`/tarefas?lista=${data.id}`);
}

export async function updateList(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  const values = textFields(formData, ["name", "color"]);
  if (!id) return { status: "error", message: "Lista não encontrada.", values };
  const parsed = listSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("task_lists").update(parsed.data).eq("id", id);
  if (error) {
    return error.code === "23505"
      ? { status: "error", fieldErrors: { name: ["Você já tem uma lista com esse nome."] }, values }
      : { status: "error", message: SAVE_ERROR, values };
  }
  refresh();
  return { status: "success", message: "Lista salva.", values };
}

/** Apaga a lista; as tarefas dela voltam para a Entrada (regra do banco). */
export async function deleteList(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Lista não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("task_lists").delete().eq("id", id);
  if (error) return { status: "error", message: "Não foi possível excluir agora." };
  refresh();
  redirect("/tarefas?ver=entrada");
}
