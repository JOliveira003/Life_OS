import { formatBRL } from "@/lib/domain/money";
import type { MonthPoint } from "@/lib/domain/finance";

const SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "R$ 12,3 mil" — rótulo compacto para o eixo. */
function compact(cents: number) {
  const reais = cents / 100;
  if (reais >= 1_000_000) return `R$ ${(reais / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (reais >= 1_000) return `R$ ${(reais / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `R$ ${reais.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

/**
 * Receitas x despesas pagas por mês. SVG próprio (sem biblioteca), com uma
 * tabela equivalente para leitores de tela.
 */
export function MonthlyChart({ points, currentMonth }: { points: MonthPoint[]; currentMonth: string }) {
  const W = 640, H = 220, padL = 64, padR = 8, padT = 12, padB = 28;
  const max = Math.max(1, ...points.flatMap((p) => [p.incomeCents, p.expenseCents]));
  // Topo do eixo arredondado para um número "redondo".
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / magnitude) * magnitude;
  const ticks = [0, top / 2, top];
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const group = plotW / points.length;
  const barW = Math.min(18, group / 3.2);
  const y = (v: number) => padT + plotH - (v / top) * plotH;
  const empty = points.every((p) => p.incomeCents === 0 && p.expenseCents === 0);

  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-semibold">Receitas e despesas</span>
        <span className="flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" aria-hidden />Receitas</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-muted/60" aria-hidden />Despesas</span>
        </span>
      </figcaption>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-3">
        {empty ? (
          <p className="py-14 text-center text-sm text-muted">O gráfico aparece quando houver lançamentos pagos.</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Gráfico de receitas e despesas dos últimos meses">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray={t === 0 ? undefined : "3 4"} />
                <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" className="tabular">
                  {compact(t)}
                </text>
              </g>
            ))}
            {points.map((p, i) => {
              const cx = padL + group * i + group / 2;
              const [, m] = p.month.split("-").map(Number) as [number, number];
              const isCurrent = p.month === currentMonth;
              return (
                <g key={p.month}>
                  <rect x={cx - barW - 1.5} y={y(p.incomeCents)} width={barW} height={Math.max(0, padT + plotH - y(p.incomeCents))} rx="3" fill="var(--accent)">
                    <title>{`Receitas em ${SHORT[m - 1]}: ${formatBRL(p.incomeCents)}`}</title>
                  </rect>
                  <rect x={cx + 1.5} y={y(p.expenseCents)} width={barW} height={Math.max(0, padT + plotH - y(p.expenseCents))} rx="3" fill="var(--muted)" fillOpacity="0.55">
                    <title>{`Despesas em ${SHORT[m - 1]}: ${formatBRL(p.expenseCents)}`}</title>
                  </rect>
                  <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill={isCurrent ? "var(--ink)" : "var(--muted)"} fontWeight={isCurrent ? 600 : 400}>
                    {SHORT[m - 1]}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <table className="sr-only">
        <caption>Receitas e despesas pagas por mês</caption>
        <thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th></tr></thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.month}><td>{p.month}</td><td>{formatBRL(p.incomeCents)}</td><td>{formatBRL(p.expenseCents)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
