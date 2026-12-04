import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { Task, TaskList } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

export const listTaskLists = cache(async (): Promise<TaskList[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_lists").select("*").order("name");
  if (error) fail("suas listas", error);
  return data;
});

/**
 * Tarefas abertas + concluídas nos últimos 30 dias + todas as subtarefas (para os contadores 2/5).
 * Volume pequeno por pessoa; o filtro de cada tela é feito em memória.
 */
export const listTasks = cache(async (): Promise<Task[]> => {
  await requireUser();
  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .or(`completed_at.is.null,completed_at.gte."${since}",parent_id.not.is.null`)
    .order("created_at");
  if (error) fail("suas tarefas", error);
  return data;
});

export async function getTaskWithSubtasks(id: string): Promise<{ task: Task; subtasks: Task[] }> {
  if (!UUID.test(id)) notFound();
  await requireUser();
  const supabase = await createClient();
  const [{ data: task, error }, { data: subtasks, error: subError }] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("*").eq("parent_id", id).order("created_at"),
  ]);
  if (error) fail("a tarefa", error);
  if (subError) fail("as subtarefas", subError);
  if (!task) notFound();
  return { task, subtasks };
}
