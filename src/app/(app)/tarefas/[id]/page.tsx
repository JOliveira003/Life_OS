import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { X } from "lucide-react";
import { getTaskWithSubtasks, listTaskLists } from "@/features/tasks/queries";
import { deleteTask, removeSubtask } from "@/features/tasks/actions";
import { AddSubtaskForm, TaskDetailForm } from "@/features/tasks/components/task-detail-form";
import { TaskCheckbox } from "@/features/tasks/components/task-checkbox";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Tarefa" };

export default function TaskPage({ params }: PageProps<"/tarefas/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <TaskDetail params={params} />
      </Suspense>
    </div>
  );
}

async function TaskDetail({ params }: { params: PageProps<"/tarefas/[id]">["params"] }) {
  const { id } = await params;
  const [{ task, subtasks }, lists] = await Promise.all([getTaskWithSubtasks(id), listTaskLists()]);
  const isSubtask = Boolean(task.parent_id);
  const backHref = task.parent_id ? `/tarefas/${task.parent_id}` : task.list_id ? `/tarefas?lista=${task.list_id}` : "/tarefas";
  const done = subtasks.filter((s) => s.completed_at).length;

  return (
    <>
      <div className="flex items-center gap-3">
        <TaskCheckbox id={task.id} done={Boolean(task.completed_at)} label={task.title} />
        <h1 className={cn("text-xl font-semibold tracking-tight", task.completed_at && "text-muted line-through")}>{task.title}</h1>
      </div>
      {isSubtask && (
        <p className="text-sm text-muted">
          Subtarefa · <Link href={backHref} className="underline underline-offset-4 hover:text-ink">voltar para a tarefa principal</Link>
        </p>
      )}

      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <TaskDetailForm
          defaults={{
            id: task.id,
            title: task.title,
            notes: task.notes,
            listId: task.list_id ?? "",
            dueDate: task.due_date ?? "",
            priority: String(task.priority),
          }}
          lists={lists}
          isSubtask={isSubtask}
          backHref={backHref}
        />
      </div>

      {!isSubtask && (
        <section aria-labelledby="subtarefas" className="space-y-3">
          <h2 id="subtarefas" className="text-sm font-semibold">
            Subtarefas {subtasks.length > 0 && <span className="font-normal text-muted">· {done}/{subtasks.length}</span>}
          </h2>
          {subtasks.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              {subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                  <TaskCheckbox id={s.id} done={Boolean(s.completed_at)} label={s.title} size="sm" />
                  <Link href={`/tarefas/${s.id}`} className={cn("flex-1 text-sm hover:underline hover:underline-offset-4", s.completed_at && "text-muted line-through")}>
                    {s.title}
                  </Link>
                  <form action={removeSubtask}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-negative" aria-label={`Remover subtarefa: ${s.title}`}>
                      <X className="size-4" aria-hidden />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <AddSubtaskForm parentId={task.id} />
        </section>
      )}

      <div className="border-t border-line pt-6">
        <ConfirmDelete action={deleteTask} id={task.id} label={isSubtask ? "Excluir subtarefa" : "Excluir tarefa"} />
      </div>
    </>
  );
}
