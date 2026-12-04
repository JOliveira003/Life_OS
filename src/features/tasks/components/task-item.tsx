import Link from "next/link";
import { CalendarDays, Flag, ListTree, StickyNote } from "lucide-react";
import { cn } from "@/lib/cn";
import { dueLabel, isOverdue } from "@/lib/domain/tasks";
import type { Task, TaskList } from "@/types/database";
import { TaskCheckbox } from "./task-checkbox";

const PRIORITY_COLOR = ["", "text-info", "text-warning", "text-negative"];
const PRIORITY_NAME = ["", "baixa", "média", "alta"];

export function TaskItem({
  task,
  today,
  list,
  subtasks,
}: {
  task: Task;
  today: string;
  list?: Pick<TaskList, "name" | "color">;
  subtasks?: { done: number; total: number };
}) {
  const done = Boolean(task.completed_at);
  const overdue = isOverdue(task, today);
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="pt-0.5">
        <TaskCheckbox id={task.id} done={done} label={task.title} />
      </div>
      <div className="min-w-0 flex-1">
        <Link
          href={`/tarefas/${task.id}`}
          className={cn("block text-sm hover:underline hover:underline-offset-4", done && "text-muted line-through")}
        >
          {task.title}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {task.due_date && (
            <span className={cn("inline-flex items-center gap-1", overdue && "font-medium text-negative", !done && task.due_date === today && "text-accent")}>
              <CalendarDays className="size-3" aria-hidden />
              {dueLabel(task.due_date, today)}
            </span>
          )}
          {task.priority > 0 && (
            <span className={cn("inline-flex items-center gap-1", PRIORITY_COLOR[task.priority])}>
              <Flag className="size-3" aria-hidden />
              Prioridade {PRIORITY_NAME[task.priority]}
            </span>
          )}
          {subtasks && subtasks.total > 0 && (
            <span className="inline-flex items-center gap-1">
              <ListTree className="size-3" aria-hidden />
              {subtasks.done}/{subtasks.total}
            </span>
          )}
          {task.notes.trim() && <StickyNote className="size-3" aria-label="Tem anotações" />}
          {list && (
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ backgroundColor: list.color }} aria-hidden />
              {list.name}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
