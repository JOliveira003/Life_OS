export const DEFAULT_TIMEZONE = "America/Sao_Paulo";

/** Fusos do Brasil primeiro (os mais usados pelo público do app). */
export const BRAZIL_TIMEZONES: ReadonlyArray<{ id: string; label: string }> = [
  { id: "America/Sao_Paulo", label: "Brasília (SP, RJ, MG, Sul, GO, DF, BA, Nordeste)" },
  { id: "America/Manaus", label: "Amazonas (Manaus)" },
  { id: "America/Cuiaba", label: "Mato Grosso (Cuiabá)" },
  { id: "America/Campo_Grande", label: "Mato Grosso do Sul (Campo Grande)" },
  { id: "America/Porto_Velho", label: "Rondônia (Porto Velho)" },
  { id: "America/Boa_Vista", label: "Roraima (Boa Vista)" },
  { id: "America/Rio_Branco", label: "Acre (Rio Branco)" },
  { id: "America/Noronha", label: "Fernando de Noronha" },
];

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Todos os fusos que o ambiente conhece, sem os do Brasil (que vêm à parte). */
export function otherTimezones(): string[] {
  const brazil = new Set(BRAZIL_TIMEZONES.map((t) => t.id));
  return Intl.supportedValuesOf("timeZone").filter((tz) => !brazil.has(tz));
}

/** Hora (0–23) no fuso do usuário. */
export function hourIn(date: Date, timeZone: string): number {
  const h = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(date);
  return Number(h);
}

export function greetingFor(date: Date, timeZone: string): string {
  const h = hourIn(date, timeZone);
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

/** Ex.: "quinta-feira, 3 de dezembro de 2026" */
export function longDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(date);
}

/** Primeiro nome para saudação; vazio se não houver nome. */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}
