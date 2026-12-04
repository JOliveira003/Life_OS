/** Datas de calendário como texto "AAAA-MM-DD" (sem hora, sem fuso). */

/** Data de hoje no fuso do usuário, ex.: "2026-12-04". */
export function todayIn(timeZone: string, now = new Date()): string {
  // en-CA formata como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Mês corrente no fuso do usuário, ex.: "2026-12". */
export function currentMonth(timeZone: string, now = new Date()): string {
  return todayIn(timeZone, now).slice(0, 7);
}

export function isMonth(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** "2026-12" → +1 → "2027-01" */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const total = y * 12 + (m - 1) + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Intervalo [início, fim) do mês, para filtrar no banco. */
export function monthRange(month: string): { from: string; to: string } {
  return { from: `${month}-01`, to: `${shiftMonth(month, 1)}-01` };
}

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-12" → "dezembro de 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return `${MONTHS[m - 1]} de ${y}`;
}

/** "2026-12-04" → "04/12" (ou "04/12/2025" se for de outro ano que o de referência) */
export function shortDate(iso: string, referenceYear?: number): string {
  const [y, m, d] = iso.split("-");
  return referenceYear && Number(y) !== referenceYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}

/** "2026-12-04" → "sexta, 4 de dezembro" — rótulo de grupo na lista de lançamentos */
export function dayHeading(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" })
    .format(date)
    .replace("-feira", "");
  return `${weekday}, ${d} de ${MONTHS[m - 1]}`;
}
