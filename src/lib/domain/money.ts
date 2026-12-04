/**
 * Dinheiro no Life OS é sempre um inteiro de centavos. Nunca usamos ponto
 * flutuante para valores: 0,1 + 0,2 não pode virar 0,30000000000000004.
 */

export const MAX_CENTS = 100_000_000_000; // R$ 1 bilhão, igual ao limite do banco

/**
 * Converte o que a pessoa digitou ("1.234,56", "R$ 50", "12,5", "12.50") em centavos.
 * Devolve null se não for um valor válido. Aceita sinal negativo só se allowNegative.
 */
export function parseMoneyInput(input: string, { allowNegative = false } = {}): number | null {
  let s = input.trim().replace(/^R\$\s*/i, "").replace(/\s+/g, "");
  let negative = false;
  if (s.startsWith("-")) {
    negative = true;
    s = s.slice(1).replace(/^R\$/i, "");
  }
  if (!s) return null;

  let intPart: string;
  let decPart = "";

  if (s.includes(",")) {
    // Formato brasileiro: pontos são milhar, vírgula é decimal.
    const pieces = s.split(",");
    if (pieces.length !== 2) return null;
    [intPart, decPart] = pieces as [string, string];
    if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(intPart)) return null;
    intPart = intPart.replaceAll(".", "");
  } else {
    const dots = s.split(".");
    if (dots.length === 2 && /^\d{1,2}$/.test(dots[1]!)) {
      // "12.5" / "12.50": teclado numérico com ponto decimal.
      [intPart, decPart] = dots as [string, string];
    } else {
      // "1.234" / "1.234.567": pontos de milhar.
      if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(s)) return null;
      intPart = s.replaceAll(".", "");
    }
  }

  if (!/^\d+$/.test(intPart) || !/^\d{0,2}$/.test(decPart)) return null;
  if (intPart.length > 12) return null;

  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, "0") || "0");
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return null;
  if (negative && !allowNegative) return null;
  return negative ? -cents : cents;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 123456 → "R$ 1.234,56" (com espaço normal, não o não-separável do Intl). */
export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/ /g, " ");
}

/** 123456 → "1.234,56" — para preencher campos de edição. */
export function centsToInput(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const int = Math.floor(abs / 100).toLocaleString("pt-BR");
  const dec = String(abs % 100).padStart(2, "0");
  return `${sign}${int},${dec}`;
}
