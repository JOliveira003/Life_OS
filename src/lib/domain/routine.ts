import { addDays } from "./tasks";
import { weekdayOf } from "./zoned";

export const WEEKDAYS = [
  { value: 0, short: "D", label: "Domingo" },
  { value: 1, short: "S", label: "Segunda" },
  { value: 2, short: "T", label: "Terça" },
  { value: 3, short: "Q", label: "Quarta" },
  { value: 4, short: "Q", label: "Quinta" },
  { value: 5, short: "S", label: "Sexta" },
  { value: 6, short: "S", label: "Sábado" },
] as const;

export type RoutineItemLike = { id: string; weekdays: number[]; active: boolean; createdDate: string };

export function scheduledOn(item: Pick<RoutineItemLike, "weekdays" | "active">, date: string): boolean {
  return item.active && item.weekdays.includes(weekdayOf(date));
}

/**
 * Consistência nos últimos `days` dias (até hoje, inclusive): feitos ÷ previstos.
 * Só conta dias a partir da criação de cada item.
 */
export function consistency(
  items: RoutineItemLike[],
  doneKeys: Set<string>, // `${itemId}:${date}`
  today: string,
  days: number,
): { expected: number; done: number; percent: number | null } {
  let expected = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const d = addDays(today, -i);
    for (const item of items) {
      if (d < item.createdDate || !scheduledOn(item, d)) continue;
      expected++;
      if (doneKeys.has(`${item.id}:${d}`)) done++;
    }
  }
  return { expected, done, percent: expected ? Math.round((done / expected) * 100) : null };
}

export function describeWeekdays(weekdays: number[]): string {
  const set = [...new Set(weekdays)].sort();
  if (set.length === 7) return "Todos os dias";
  if (set.join() === "1,2,3,4,5") return "Dias úteis";
  if (set.join() === "0,6") return "Fins de semana";
  const names = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  return set.map((d) => names[d]).join(", ");
}
