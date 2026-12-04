/**
 * Conversões entre um instante (Date/UTC) e data + hora "de parede" num fuso.
 * Sem bibliotecas: usa Intl, que já conhece as regras de cada fuso.
 */

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  let f = partsFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
    });
    partsFormatters.set(timeZone, f);
  }
  return f;
}

const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export type ZonedParts = { date: string; time: string; weekday: number };

/** Instante → data "AAAA-MM-DD", hora "HH:MM" e dia da semana (0 = domingo) no fuso. */
export function zonedParts(at: Date, timeZone: string): ZonedParts {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(at).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    weekday: WD[p.weekday as string] ?? 0,
  };
}

/** Diferença (ms) entre a hora de parede do fuso e UTC naquele instante. */
function offsetAt(at: Date, timeZone: string): number {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(at).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!, +p.second!);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Data + hora de parede num fuso → instante. Ex.: ("2026-12-04", "19:00", "America/Sao_Paulo") → 22:00 UTC. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = offsetAt(new Date(guess), timeZone);
  let t = guess - first;
  const second = offsetAt(new Date(t), timeZone);
  if (second !== first) t = guess - second; // atravessou mudança de horário de verão
  return new Date(t);
}

/** Dia da semana (0 = domingo) de uma data "AAAA-MM-DD". */
export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/** Dias entre duas datas "AAAA-MM-DD" (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
