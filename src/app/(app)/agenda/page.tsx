import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bell, ChevronLeft, ChevronRight, ListChecks, Plus, Repeat } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listEventsBetween } from "@/features/calendar/queries";
import { listTasks } from "@/features/tasks/queries";
import { buttonClass } from "@/components/ui/button-styles";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { buildCalendarDays, monthGrid, weekStart, type CalItem } from "@/lib/domain/calendar";
import { dayHeading, isIsoDate, monthLabel, shiftMonth, todayIn } from "@/lib/domain/month";
import { addDays } from "@/lib/domain/tasks";
import { zonedToUtc } from "@/lib/domain/zoned";

export const metadata: Metadata = { title: "Agenda" };

type View = "mes" | "semana" | "dia" | "lista";
const VIEWS: { key: View; label: string }[] = [
  { key: "dia", label: "Dia" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mês" },
  { key: "lista", label: "Lista" },
];
const WEEK_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export default function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Agenda searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Agenda({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  const tz = profile.timezone;
  const today = todayIn(tz);
  const view: View = (["mes", "semana", "dia", "lista"] as const).find((v) => v === params.visao) ?? "mes";
  const date = isIsoDate(params.data) ? params.data : today;

  // Intervalo [from, to) de datas locais que a visão mostra.
  let from: string, to: string, prev: string, next: string, title: string;
  if (view === "mes") {
    const grid = monthGrid(date.slice(0, 7));
    from = grid[0]!;
    to = addDays(grid[41]!, 1);
    prev = `${shiftMonth(date.slice(0, 7), -1)}-01`;
    next = `${shiftMonth(date.slice(0, 7), 1)}-01`;
    title = monthLabel(date.slice(0, 7));
  } else if (view === "semana") {
    from = weekStart(date);
    to = addDays(from, 7);
    prev = addDays(from, -7);
    next = to;
    title = `${dayHeading(from).split(", ")[1]} – ${dayHeading(addDays(from, 6)).split(", ")[1]}`;
  } else if (view === "dia") {
    from = date;
    to = addDays(date, 1);
    prev = addDays(date, -1);
    next = to;
    title = date === today ? `Hoje, ${dayHeading(date).split(", ")[1]}` : dayHeading(date);
  } else {
    from = date;
    to = addDays(date, 30);
    prev = addDays(date, -30);
    next = to;
    title = "Próximos 30 dias";
  }

  const [events, tasks] = await Promise.all([
    listEventsBetween(zonedToUtc(addDays(from, -1), "00:00", tz), zonedToUtc(addDays(to, 1), "00:00", tz)),
    listTasks(),
  ]);
  const days = buildCalendarDays(
    events,
    tasks.filter((t) => !t.parent_id),
    from,
    to,
    tz,
  );
  const href = (v: View, d: string) => `/agenda?visao=${v}&data=${d}`;
  const now = new Date();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={href(view, prev)} className="grid size-9 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface text-muted hover:text-ink" aria-label="Anterior">
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
          <Link href={href(view, next)} className="grid size-9 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface text-muted hover:text-ink" aria-label="Próximo">
            <ChevronRight className="size-4" aria-hidden />
          </Link>
          <Link href={href(view, today)} className={buttonClass("secondary", "h-9")}>Hoje</Link>
          <h2 className="ml-1 text-base font-semibold capitalize">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <nav aria-label="Visões" className="flex rounded-[var(--radius-control)] border border-line-strong bg-surface-2 p-0.5">
            {VIEWS.map((v) => (
              <Link
                key={v.key}
                href={href(v.key, date)}
                aria-current={view === v.key ? "page" : undefined}
                className={cn("rounded-[6px] px-3 py-1.5 text-sm", view === v.key ? "bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--line)]" : "text-muted hover:text-ink")}
              >
                {v.label}
              </Link>
            ))}
          </nav>
          <Link href={`/agenda/novo?data=${view === "mes" ? (date.slice(0, 7) === today.slice(0, 7) ? today : date) : date}`} className={buttonClass("primary", "h-9")}>
            <Plus className="size-4" aria-hidden />
            <span className="hidden sm:inline">Novo</span>
            <span className="sr-only sm:hidden">Novo compromisso</span>
          </Link>
        </div>
      </div>

      {view === "mes" && <MonthView month={date.slice(0, 7)} selected={date} today={today} days={days} />}
      {view === "semana" && (
        <div className="grid gap-3 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => (
            <DayColumn key={d} date={d} today={today} items={days.get(d) ?? []} now={now} compact />
          ))}
        </div>
      )}
      {view === "dia" && <DayColumn date={date} today={today} items={days.get(date) ?? []} now={now} />}
      {view === "lista" && <AgendaList from={from} to={to} today={today} days={days} now={now} />}
    </div>
  );
}

function MonthView({ month, selected, today, days }: { month: string; selected: string; today: string; days: Map<string, CalItem[]> }) {
  const grid = monthGrid(month);
  const selectedItems = days.get(selected) ?? [];
  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        <div className="grid grid-cols-7 border-b border-line text-center text-xs text-muted">
          {WEEK_SHORT.map((d) => (
            <div key={d} className="py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((d, i) => {
            const items = days.get(d) ?? [];
            const inMonth = d.startsWith(month);
            return (
              <Link
                key={d}
                href={`/agenda?visao=mes&data=${d}`}
                className={cn(
                  "min-h-16 border-line p-1 text-left hover:bg-surface-2/60 sm:min-h-24 sm:p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < 35 && "border-b",
                  !inMonth && "bg-surface-2/40",
                  d === selected && "ring-2 ring-inset ring-accent/60",
                )}
              >
                <span
                  className={cn(
                    "tabular inline-grid size-6 place-items-center rounded-full text-xs",
                    d === today ? "bg-accent font-semibold text-accent-ink" : inMonth ? "text-ink" : "text-muted",
                  )}
                >
                  {Number(d.slice(8))}
                </span>
                {/* Celular: pontinhos. Computador: títulos. */}
                <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {items.slice(0, 4).map((it) => (
                    <span key={it.key} className="size-1.5 rounded-full" style={{ backgroundColor: it.color }} />
                  ))}
                </span>
                <span className="mt-1 hidden space-y-0.5 sm:block">
                  {items.slice(0, 3).map((it) => (
                    <span key={it.key} className={cn("flex items-center gap-1 truncate rounded px-1 text-[11px] leading-5", it.done && "line-through opacity-60")} style={{ backgroundColor: it.allDay && it.kind === "event" ? `${it.color}22` : undefined }}>
                      {it.kind === "task" ? (
                        <ListChecks className="size-3 shrink-0 text-muted" aria-hidden />
                      ) : (
                        !it.allDay && <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: it.color }} />
                      )}
                      {it.startTime && <span className="tabular text-muted">{it.startTime}</span>}
                      <span className="truncate">{it.title}</span>
                    </span>
                  ))}
                  {items.length > 3 && <span className="block px-1 text-[11px] text-muted">+{items.length - 3}</span>}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <section aria-label={`Itens de ${dayHeading(selected)}`} className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold capitalize">{selected === today ? "Hoje" : dayHeading(selected)}</h3>
          <Link href={`/agenda?visao=dia&data=${selected}`} className="text-sm text-muted hover:text-ink">Abrir dia</Link>
        </div>
        <ItemList items={selectedItems} empty="Nada marcado neste dia." now={new Date()} />
      </section>
    </div>
  );
}

function DayColumn({ date, today, items, now, compact = false }: { date: string; today: string; items: CalItem[]; now: Date; compact?: boolean }) {
  return (
    <section aria-label={dayHeading(date)} className={cn(compact && "min-w-0")}>
      {compact && (
        <Link href={`/agenda?visao=dia&data=${date}`} className="mb-2 flex items-baseline gap-2 md:flex-col md:gap-0">
          <span className="text-xs uppercase text-muted">{WEEK_SHORT[new Date(`${date}T12:00:00Z`).getUTCDay()]}</span>
          <span className={cn("tabular text-lg font-semibold", date === today && "text-accent")}>{Number(date.slice(8))}</span>
        </Link>
      )}
      <ItemList items={items} empty={compact ? "—" : "Nada marcado. Use “Novo” para adicionar um compromisso."} now={now} compact={compact} />
    </section>
  );
}

function AgendaList({ from, to, today, days, now }: { from: string; to: string; today: string; days: Map<string, CalItem[]>; now: Date }) {
  const dates: string[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) if (days.has(d)) dates.push(d);
  if (!dates.length) {
    return <p className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-8 text-center text-sm text-muted">Nada marcado nos próximos 30 dias.</p>;
  }
  return (
    <div className="space-y-5">
      {dates.map((d) => (
        <section key={d} className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted">{d === today ? "Hoje" : dayHeading(d)}</h3>
          <ItemList items={days.get(d)!} empty="" now={now} />
        </section>
      ))}
    </div>
  );
}

function ItemList({ items, empty, now, compact = false }: { items: CalItem[]; empty: string; now: Date; compact?: boolean }) {
  if (!items.length) return <p className={cn("text-sm text-muted", !compact && "rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-6 text-center")}>{empty}</p>;
  return (
    <ul className={cn("overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface", compact ? "divide-y divide-line" : "divide-y divide-line")}>
      {items.map((it) => {
        const reminding =
          it.start && it.reminderMinutes !== null && now.getTime() >= it.start.getTime() - it.reminderMinutes * 60_000 && now < it.start;
        return (
          <li key={it.key}>
            <Link href={it.href} className={cn("flex items-start gap-2.5 hover:bg-surface-2/60", compact ? "px-2.5 py-2" : "px-4 py-3")}>
              {it.kind === "task" ? (
                <ListChecks className="mt-0.5 size-3.5 shrink-0 text-muted" aria-label="Tarefa" />
              ) : (
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ backgroundColor: it.color }} aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm", compact ? "truncate" : "", it.done && "text-muted line-through")}>{it.title}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <span className="tabular">
                    {it.kind === "task" ? "Prazo de tarefa" : it.allDay ? (it.firstDay !== it.lastDay ? "Vários dias" : "Dia inteiro") : `${it.startTime}–${it.endTime}`}
                  </span>
                  {it.recurring && !compact && <Repeat className="size-3" aria-label="Repete" />}
                  {reminding && (
                    <span className="inline-flex items-center gap-0.5 font-medium text-warning">
                      <Bell className="size-3" aria-hidden />
                      Em breve
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
