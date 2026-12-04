import type { Task } from "@/types/database";

/** Datas são "AAAA-MM-DD" no fuso do usuário; comparar como texto funciona. */

export type TaskLike = Pick<Task, "due_date" | "completed_at" | "priority" | "created_at">;

export const PRIORITIES = [
  { value: 0, label: "Sem prioridade" },
  { value: 1, label: "Baixa" },
  { value: 2, label: "Média" },
  { value: 3, label: "Alta" },
] as const;

export function isOverdue(t: TaskLike, today: string): boolean {
  return !t.completed_at && t.due_date !== null && t.due_date < today;
}

/** Soma dias a uma data "AAAA-MM-DD". */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Rótulo curto do prazo: "Hoje", "Amanhã", "Ontem", "Atrasada 3 dias", "sexta", "15/12". */
export function dueLabel(due: string, today: string): string {
  const diff = daysBetween(today, due);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff === -1) return "Ontem";
  if (diff < -1) return `Atrasada ${-diff} dias`;
  if (diff < 7) return WEEKDAYS[new Date(`${due}T12:00:00Z`).getUTCDay()]!;
  const [y, m, d] = due.split("-");
  return y === today.slice(0, 4) ? `${d}/${m}` : `${d}/${m}/${y}`;
}

/** Abertas: atrasadas e com prazo mais próximo primeiro, depois prioridade, depois as mais antigas. */
export function compareOpenTasks(a: TaskLike, b: TaskLike): number {
  if (a.due_date !== b.due_date) {
    if (a.due_date === null) return 1;
    if (b.due_date === null) return -1;
    return a.due_date < b.due_date ? -1 : 1;
  }
  if (a.priority !== b.priority) return b.priority - a.priority;
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}

export type TaskGroupKey = "overdue" | "today" | "upcoming" | "someday";

export function groupOf(t: TaskLike, today: string): TaskGroupKey {
  if (t.due_date === null) return "someday";
  if (t.due_date < today) return "overdue";
  if (t.due_date === today) return "today";
  return "upcoming";
}

export const GROUP_LABEL: Record<TaskGroupKey, string> = {
  overdue: "Atrasadas",
  today: "Hoje",
  upcoming: "Próximas",
  someday: "Sem data",
};
