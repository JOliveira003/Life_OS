import { formatDecimal } from "@/lib/domain/body";

/** Evolução de uma medida (SVG próprio, com tabela para leitores de tela). */
export function LineChart({ points, unit, name }: { points: { date: string; value: number }[]; unit: string; name: string }) {
  if (points.length < 2) {
    return <p className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-10 text-center text-sm text-muted">O gráfico aparece a partir de dois registros de {name.toLowerCase()}.</p>;
  }
  const W = 640, H = 220, padL = 56, padR = 16, padT = 16, padB = 28;
  const t = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const t0 = t(points[0]!.date), t1 = t(points.at(-1)!.date);
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.15, hi * 0.01, 0.5);
  lo -= pad;
  hi += pad;
  const x = (d: string) => padL + ((t(d) - t0) / Math.max(1, t1 - t0)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const ticks = [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1];
  const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const labelIdx = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];

  return (
    <figure className="rounded-[var(--radius-card)] border border-line bg-surface p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Evolução de ${name}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {formatDecimal(Math.round(v * 10) / 10)}
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p) => (
          <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r="3.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2">
            <title>{`${dm(p.date)}: ${formatDecimal(p.value)} ${unit}`}</title>
          </circle>
        ))}
        {labelIdx.map((i) => (
          <text key={i} x={x(points[i]!.date)} y={H - 8} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--muted)">
            {dm(points[i]!.date)}
          </text>
        ))}
      </svg>
      <table className="sr-only">
        <caption>{name} por data</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}><td>{p.date}</td><td>{formatDecimal(p.value)} {unit}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
