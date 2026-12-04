import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, CalendarRange, CheckCheck, Inbox, ListTodo, Pencil, Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listTaskLists, listTasks } from "@/features/tasks/queries";
import { NewListButton } from "@/features/tasks/components/list-forms";
import { QuickAddTask } from "@/features/tasks/components/quick-add";
import { TaskItem } from "@/features/tasks/components/task-item";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { todayIn, dayHeading } from "@/lib/domain/month";
import { addDays, compareOpenTasks, GROUP_LABEL, groupOf, type TaskGroupKey } from "@/lib/domain/tasks";
import type { Task, TaskList } from "@/types/database";

export const metadata: Metadata = { title: "Tarefas" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type View = "hoje" | "semana" | "todas" | "entrada" | "concluidas" | "lista";

const VIEWS: { key: Exclude<View, "lista">; label: string; Icon: typeof Inbox }[] = [
  { key: "hoje", label: "Hoje", Icon: CalendarDays },
  { key: "semana", label: "Próximos 7 dias", Icon: CalendarRange },
  { key: "todas", label: "Todas", Icon: ListTodo },
  { key: "entrada", label: "Entrada", Icon: Inbox },
  { key: "concluidas", label: "Concluídas", Icon: CheckCheck },
];

export default function TasksPage({ searchParams }: PageProps<"/tarefas">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Tarefas</h1>
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <Tasks searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Tasks({ searchParams }: { searchParams: PageProps<"/tarefas">["searchParams"] }) {
  const [profile, params, lists, tasks] = await Promise.all([requireProfile(), searchParams, listTaskLists(), listTasks()]);
  const today = todayIn(profile.timezone);
  const weekEnd = addDays(today, 6);

  const listId = typeof params.lista === "string" && UUID.test(params.lista) ? params.lista : null;
  const currentList = listId ? lists.find((l) => l.id === listId) ?? null : null;
  const view: View = currentList
    ? "lista"
    : (["hoje", "semana", "todas", "entrada", "concluidas"] as const).find((v) => v === params.ver) ?? "hoje";

  const top = tasks.filter((t) => !t.parent_id);
  const open = top.filter((t) => !t.completed_at).sort(compareOpenTasks);
  const subCount = new Map<string, { done: number; total: number }>();
  for (const t of tasks) {
    if (!t.parent_id) continue;
    const c = subCount.get(t.parent_id) ?? { done: 0, total: 0 };
    c.total += 1;
    if (t.completed_at) c.done += 1;
    subCount.set(t.parent_id, c);
  }
  const listsById = new Map(lists.map((l) => [l.id, l]));

  const filters: Record<Exclude<View, "lista">, (t: Task) => boolean> = {
    hoje: (t) => t.due_date !== null && t.due_date <= today,
    semana: (t) => t.due_date !== null && t.due_date <= weekEnd,
    todas: () => true,
    entrada: (t) => t.list_id === null,
    concluidas: () => false,
  };
  const counts = Object.fromEntries(VIEWS.map((v) => [v.key, open.filter(filters[v.key]).length]));
  const listCounts = new Map(lists.map((l) => [l.id, open.filter((t) => t.list_id === l.id).length]));

  const visible =
    view === "concluidas"
      ? top.filter((t) => t.completed_at).sort((a, b) => (a.completed_at! < b.completed_at! ? 1 : -1))
      : view === "lista"
        ? open.filter((t) => t.list_id === listId)
        : open.filter(filters[view]);

  const title = view === "lista" ? currentList!.name : VIEWS.find((v) => v.key === view)!.label;
  const defaultDue = view === "hoje" ? today : "";

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <TaskSidebar view={view} listId={listId} counts={counts} lists={lists} listCounts={listCounts} />

      <section aria-labelledby="titulo-lista" className="min-w-0 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="titulo-lista" className="flex items-center gap-2 text-lg font-semibold">
            {currentList && <span className="size-3 rounded-full" style={{ backgroundColor: currentList.color }} aria-hidden />}
            {title}
          </h2>
          {currentList && (
            <Link href={`/tarefas/listas/${currentList.id}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
              <Pencil className="size-3.5" aria-hidden />
              Editar lista
            </Link>
          )}
        </div>

        {view !== "concluidas" && <QuickAddTask listId={listId} defaultDue={defaultDue} />}

        {visible.length === 0 ? (
          <EmptyState
            title={
              view === "concluidas"
                ? "Nada concluído nos últimos 30 dias"
                : view === "hoje"
                  ? "Nada para hoje"
                  : "Nenhuma tarefa aqui"
            }
            text={
              view === "hoje"
                ? "Tarefas com prazo para hoje ou atrasadas aparecem aqui. Use o campo acima para adicionar."
                : view === "concluidas"
                  ? "Quando você concluir tarefas, elas ficam aqui por 30 dias."
                  : "Use o campo acima para adicionar a primeira."
            }
          />
        ) : view === "concluidas" ? (
          <TaskGroup tasks={visible} today={today} listsById={listsById} subCount={subCount} showList />
        ) : view === "semana" ? (
          <WeekGroups tasks={visible} today={today} listsById={listsById} subCount={subCount} />
        ) : (
          <DueGroups tasks={visible} today={today} listsById={listsById} subCount={subCount} showList={view !== "lista"} />
        )}
      </section>
    </div>
  );
}

type GroupProps = {
  tasks: Task[];
  today: string;
  listsById: Map<string, TaskList>;
  subCount: Map<string, { done: number; total: number }>;
  showList?: boolean;
};

function TaskGroup({ tasks, today, listsById, subCount, showList, heading, tone }: GroupProps & { heading?: string; tone?: "danger" }) {
  return (
    <div className="space-y-2">
      {heading && (
        <h3 className={cn("text-xs font-medium uppercase tracking-wide", tone === "danger" ? "text-negative" : "text-muted")}>
          {heading} <span className="font-normal">· {tasks.length}</span>
        </h3>
      )}
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        {tasks.map((t) => (
          <TaskItem
            key={t.id}
            task={t}
            today={today}
            list={showList && t.list_id ? listsById.get(t.list_id) : undefined}
            subtasks={subCount.get(t.id)}
          />
        ))}
      </ul>
    </div>
  );
}

function DueGroups(props: GroupProps) {
  const order: TaskGroupKey[] = ["overdue", "today", "upcoming", "someday"];
  const groups = new Map<TaskGroupKey, Task[]>();
  for (const t of props.tasks) {
    const k = groupOf(t, props.today);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return (
    <div className="space-y-6">
      {order
        .filter((k) => groups.has(k))
        .map((k) => (
          <TaskGroup key={k} {...props} tasks={groups.get(k)!} heading={GROUP_LABEL[k]} tone={k === "overdue" ? "danger" : undefined} />
        ))}
    </div>
  );
}

function WeekGroups(props: GroupProps) {
  const overdue = props.tasks.filter((t) => t.due_date! < props.today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(props.today, i));
  return (
    <div className="space-y-6">
      {overdue.length > 0 && <TaskGroup {...props} showList tasks={overdue} heading="Atrasadas" tone="danger" />}
      {days.map((d, i) => {
        const items = props.tasks.filter((t) => t.due_date === d);
        if (!items.length) return null;
        const label = i === 0 ? "Hoje" : i === 1 ? "Amanhã" : dayHeading(d);
        return <TaskGroup key={d} {...props} showList tasks={items} heading={label} />;
      })}
    </div>
  );
}

function TaskSidebar({
  view,
  listId,
  counts,
  lists,
  listCounts,
}: {
  view: View;
  listId: string | null;
  counts: Record<string, number>;
  lists: TaskList[];
  listCounts: Map<string, number>;
}) {
  const item = (active: boolean) =>
    cn(
      "flex h-9 shrink-0 items-center gap-2.5 rounded-[var(--radius-control)] px-3 text-sm transition-colors",
      active ? "bg-surface-2 font-medium text-ink" : "text-muted hover:bg-surface-2/60 hover:text-ink",
    );
  return (
    <nav aria-label="Filtros de tarefas" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-1 md:flex-col">
        {VIEWS.map(({ key, label, Icon }) => (
          <li key={key}>
            <Link href={`/tarefas?ver=${key}`} aria-current={view === key ? "page" : undefined} className={item(view === key)}>
              <Icon className={cn("size-4", view === key && "text-accent")} aria-hidden />
              <span className="flex-1 whitespace-nowrap">{label}</span>
              {key !== "concluidas" && counts[key]! > 0 && <span className="tabular text-xs text-muted">{counts[key]}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 hidden md:block">
        <p className="px-3 text-xs font-medium uppercase tracking-wide text-muted">Listas</p>
        <ul className="mt-2 space-y-0.5">
          {lists.map((l) => (
            <li key={l.id}>
              <Link href={`/tarefas?lista=${l.id}`} aria-current={listId === l.id ? "page" : undefined} className={item(listId === l.id)}>
                <span className="size-2.5 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
                <span className="flex-1 truncate">{l.name}</span>
                {listCounts.get(l.id)! > 0 && <span className="tabular text-xs text-muted">{listCounts.get(l.id)}</span>}
              </Link>
            </li>
          ))}
          <li>
            <NewListButton />
          </li>
        </ul>
      </div>
      {/* Celular: listas como atalhos numa segunda faixa rolável. */}
      <ul className="mt-2 flex gap-1 md:hidden">
        {lists.map((l) => (
          <li key={l.id}>
            <Link href={`/tarefas?lista=${l.id}`} aria-current={listId === l.id ? "page" : undefined} className={item(listId === l.id)}>
              <span className="size-2.5 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
              <span className="whitespace-nowrap">{l.name}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/tarefas/listas/nova" className={item(false)}>
            <Plus className="size-4" aria-hidden />
            <span className="whitespace-nowrap">Nova lista</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
