import { addDays } from "./tasks";
import { daysBetween, weekdayOf, zonedParts, zonedToUtc } from "./zoned";

export type RecurFreq = "daily" | "weekly" | "monthly" | "yearly";

export type EventLike = {
  id: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  recur_freq: RecurFreq | null;
  recur_interval: number;
  recur_weekdays: number[] | null;
  recur_until: string | null;
  exdates: string[];
};

export type Occurrence = {
  eventId: string;
  /** Data local de início "AAAA-MM-DD" (identifica a ocorrência numa série). */
  date: string;
  /** Data local do último dia (eventos de vários dias). */
  endDate: string;
  start: Date;
  end: Date;
  startTime: string;
  endTime: string;
};

const MAX_STEPS = 20_000;

function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Gera as datas da série, em ordem, a partir da data base. */
function* seriesDates(base: string, ev: EventLike): Generator<string> {
  const interval = Math.max(1, ev.recur_interval);
  const [by, bm, bd] = base.split("-").map(Number) as [number, number, number];
  switch (ev.recur_freq) {
    case null:
      yield base;
      return;
    case "daily":
      for (let k = 0; k < MAX_STEPS; k++) yield addDays(base, k * interval);
      return;
    case "weekly": {
      const days = [...new Set(ev.recur_weekdays?.length ? ev.recur_weekdays : [weekdayOf(base)])].sort();
      const weekStart = addDays(base, -weekdayOf(base));
      for (let w = 0; w < MAX_STEPS; w++) {
        const start = addDays(weekStart, w * 7 * interval);
        for (const wd of days) {
          const d = addDays(start, wd);
          if (d >= base) yield d;
        }
      }
      return;
    }
    case "monthly":
      for (let k = 0; k < MAX_STEPS; k++) {
        const total = by * 12 + (bm - 1) + k * interval;
        const y = Math.floor(total / 12);
        const m = (total % 12) + 1;
        if (bd <= daysInMonth(y, m)) yield `${y}-${String(m).padStart(2, "0")}-${String(bd).padStart(2, "0")}`;
      }
      return;
    case "yearly":
      for (let k = 0; k < MAX_STEPS; k++) {
        const y = by + k * interval;
        if (bd <= daysInMonth(y, bm)) yield `${y}-${String(bm).padStart(2, "0")}-${String(bd).padStart(2, "0")}`;
      }
      return;
  }
}

/**
 * Ocorrências de um evento que tocam o intervalo [from, to) de datas locais.
 * Cada ocorrência mantém a mesma hora de parede no fuso do usuário.
 */
export function expandEvent(ev: EventLike, from: string, to: string, timeZone: string): Occurrence[] {
  const start = new Date(ev.starts_at);
  const end = new Date(ev.ends_at);
  const durationMs = end.getTime() - start.getTime();
  const s = zonedParts(start, timeZone);
  const e = zonedParts(end, timeZone);
  const spanDays = Math.max(0, daysBetween(s.date, e.date));
  const startTime = ev.all_day ? "00:00" : s.time;
  const excluded = new Set(ev.exdates);
  const earliest = addDays(from, -spanDays);
  const out: Occurrence[] = [];

  let steps = 0;
  for (const d of seriesDates(s.date, ev)) {
    if (++steps > MAX_STEPS) break;
    if (d >= to) break;
    if (ev.recur_until && d > ev.recur_until) break;
    if (d < earliest || excluded.has(d)) continue;
    const occStart = zonedToUtc(d, startTime, timeZone);
    const occEnd = new Date(occStart.getTime() + durationMs);
    const endParts = zonedParts(occEnd, timeZone);
    out.push({
      eventId: ev.id,
      date: d,
      endDate: ev.all_day ? addDays(d, spanDays) : endParts.date,
      start: occStart,
      end: occEnd,
      startTime,
      endTime: endParts.time,
    });
  }
  return out;
}

const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Descrição curta da repetição, ex.: "Toda semana: seg, qua" / "A cada 2 meses". */
export function describeRecurrence(ev: Pick<EventLike, "recur_freq" | "recur_interval" | "recur_weekdays" | "recur_until">): string | null {
  if (!ev.recur_freq) return null;
  const n = ev.recur_interval;
  const unit = { daily: ["Todo dia", "dias"], weekly: ["Toda semana", "semanas"], monthly: ["Todo mês", "meses"], yearly: ["Todo ano", "anos"] }[ev.recur_freq];
  let text = n === 1 ? unit[0]! : `A cada ${n} ${unit[1]}`;
  if (ev.recur_freq === "weekly" && ev.recur_weekdays?.length) {
    text += `: ${[...ev.recur_weekdays].sort().map((d) => WEEKDAY_SHORT[d]).join(", ")}`;
  }
  if (ev.recur_until) {
    const [y, m, d] = ev.recur_until.split("-");
    text += ` · até ${d}/${m}/${y}`;
  }
  return text;
}
