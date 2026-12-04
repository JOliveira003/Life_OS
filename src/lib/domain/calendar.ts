import { addDays } from "./tasks";
import { expandEvent, type EventLike } from "./recurrence";
import { weekdayOf } from "./zoned";

export type CalItem = {
  key: string;
  kind: "event" | "task";
  title: string;
  color: string;
  /** Dia em que o item aparece nesta lista. */
  day: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  /** Primeiro e último dia (eventos de vários dias). */
  firstDay: string;
  lastDay: string;
  href: string;
  done: boolean;
  recurring: boolean;
  reminderMinutes: number | null;
  start: Date | null;
};

type EventInput = EventLike & { title: string; color: string; reminder_minutes: number | null };
type TaskInput = { id: string; title: string; due_date: string | null; completed_at: string | null };

/**
 * Itens de calendário por dia no intervalo [from, to).
 * Eventos de vários dias aparecem em cada dia que ocupam.
 */
export function buildCalendarDays(
  events: EventInput[],
  tasks: TaskInput[],
  from: string,
  to: string,
  timeZone: string,
): Map<string, CalItem[]> {
  const days = new Map<string, CalItem[]>();
  const push = (item: CalItem) => {
    if (item.day < from || item.day >= to) return;
    const list = days.get(item.day) ?? [];
    list.push(item);
    days.set(item.day, list);
  };

  for (const ev of events) {
    for (const occ of expandEvent(ev, from, to, timeZone)) {
      // Evento com horário que termina exatamente à meia-noite não "vaza" para o dia seguinte.
      const last = !ev.all_day && occ.endDate > occ.date && occ.endTime === "00:00" ? addDays(occ.endDate, -1) : occ.endDate;
      for (let d = occ.date; d <= last; d = addDays(d, 1)) {
        push({
          key: `e:${ev.id}:${occ.date}:${d}`,
          kind: "event",
          title: ev.title,
          color: ev.color,
          day: d,
          allDay: ev.all_day || d !== occ.date,
          startTime: ev.all_day || d !== occ.date ? null : occ.startTime,
          endTime: ev.all_day || d !== occ.date ? null : occ.endTime,
          firstDay: occ.date,
          lastDay: last,
          href: `/agenda/evento/${ev.id}?data=${occ.date}`,
          done: false,
          recurring: ev.recur_freq !== null,
          reminderMinutes: ev.reminder_minutes,
          start: occ.start,
        });
      }
    }
  }

  for (const t of tasks) {
    if (!t.due_date) continue;
    push({
      key: `t:${t.id}`,
      kind: "task",
      title: t.title,
      color: "var(--muted)",
      day: t.due_date,
      allDay: true,
      startTime: null,
      endTime: null,
      firstDay: t.due_date,
      lastDay: t.due_date,
      href: `/tarefas/${t.id}`,
      done: Boolean(t.completed_at),
      recurring: false,
      reminderMinutes: null,
      start: null,
    });
  }

  // Dia inteiro primeiro, depois por horário; tarefas depois dos eventos de dia inteiro.
  for (const list of days.values()) {
    list.sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      if (a.allDay) return a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === "event" ? -1 : 1;
      return (a.startTime ?? "").localeCompare(b.startTime ?? "");
    });
  }
  return days;
}

/** Primeiro dia (domingo) da semana de uma data. */
export function weekStart(date: string): string {
  return addDays(date, -weekdayOf(date));
}

/** 42 dias (6 semanas) que formam a grade do mês. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
