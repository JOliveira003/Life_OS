import { addDays } from "./tasks";
import { weekdayOf } from "./zoned";

export const DEFAULT_METRICS: { name: string; unit: string }[] = [
  { name: "Peso", unit: "kg" },
  { name: "Cintura", unit: "cm" },
  { name: "Quadril", unit: "cm" },
  { name: "Peito", unit: "cm" },
  { name: "Braço", unit: "cm" },
  { name: "Coxa", unit: "cm" },
  { name: "Panturrilha", unit: "cm" },
  { name: "Gordura corporal", unit: "%" },
];

/** "72,4" / "72.4" / "72" → 72.4. Até 2 casas decimais. null se inválido. */
export function parseDecimal(input: string): number | null {
  const s = input.trim().replace(/\s/g, "");
  if (!/^\d{1,5}([.,]\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(",", "."));
  return n > 0 ? n : null;
}

/** 72.4 → "72,4"; 72 → "72"; 72.45 → "72,45" */
export function formatDecimal(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** Diferença com sinal: "+1,2" / "−0,8" / "0" (sem juízo de bom ou ruim). */
export function formatDiff(diff: number): string {
  const rounded = Math.round(diff * 100) / 100;
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : "−"}${formatDecimal(Math.abs(rounded))}`;
}

export type Entry = { metric_id: string; measured_on: string; value: number };

/** Valor mais recente de uma medida até uma data (inclusive). */
export function valueAt(entries: Entry[], metricId: string, date: string): Entry | null {
  let best: Entry | null = null;
  for (const e of entries) {
    if (e.metric_id !== metricId || e.measured_on > date) continue;
    if (!best || e.measured_on > best.measured_on) best = e;
  }
  return best;
}

export type ComparisonRow = { metricId: string; a: Entry | null; b: Entry | null; diff: number | null };

/** Compara cada medida entre duas datas (usa o último registro até cada data). */
export function compareAt(metricIds: string[], entries: Entry[], dateA: string, dateB: string): ComparisonRow[] {
  return metricIds.map((id) => {
    const a = valueAt(entries, id, dateA);
    const b = valueAt(entries, id, dateB);
    return { metricId: id, a, b, diff: a && b ? Math.round((b.value - a.value) * 100) / 100 : null };
  });
}

/** Último registro e a diferença para o anterior. */
export function latestChange(entries: Entry[], metricId: string): { latest: Entry | null; previous: Entry | null; diff: number | null } {
  const list = entries.filter((e) => e.metric_id === metricId).sort((x, y) => (x.measured_on < y.measured_on ? 1 : -1));
  const latest = list[0] ?? null;
  const previous = list[1] ?? null;
  return { latest, previous, diff: latest && previous ? Math.round((latest.value - previous.value) * 100) / 100 : null };
}

export type MealStatus = "followed" | "partial" | "skipped";
export type MealItemLike = { id: string; weekdays: number[]; active: boolean; createdDate: string };

/**
 * Quanto do plano foi seguido nos últimos `days` dias.
 * Seguiu = 1, em parte = ½, pulou ou sem registro = 0.
 * Hoje só conta o que já foi registrado (o dia ainda não acabou).
 */
export function mealAdherence(
  items: MealItemLike[],
  logs: Map<string, MealStatus>, // `${itemId}:${date}`
  today: string,
  days: number,
): { expected: number; score: number; percent: number | null } {
  let expected = 0;
  let score = 0;
  for (let i = 0; i < days; i++) {
    const d = addDays(today, -i);
    for (const item of items) {
      if (!item.active || d < item.createdDate || !item.weekdays.includes(weekdayOf(d))) continue;
      const status = logs.get(`${item.id}:${d}`);
      if (d === today && !status) continue;
      expected++;
      if (status === "followed") score += 1;
      else if (status === "partial") score += 0.5;
    }
  }
  return { expected, score, percent: expected ? Math.round((score / expected) * 100) : null };
}
