/**
 * Aceita só caminhos internos (/algo) para redirecionar depois do login ou de
 * um link de e-mail. Bloqueia URLs externas e truques como //site.com e /\site.com,
 * que levariam o usuário para fora do app (open redirect).
 */
export function safeNextPath(value: unknown, fallback = "/inicio"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  // Caracteres de controle podem ser usados para disfarçar destinos.
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const parsed = new URL(value, "http://interno.invalid");
    if (parsed.origin !== "http://interno.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
