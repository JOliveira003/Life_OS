import type { Metadata } from "next";
import { Suspense } from "react";
import { listBodyEntries, listMetrics } from "@/features/body/queries";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { compareAt, formatDecimal, formatDiff } from "@/lib/domain/body";
import { isIsoDate } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Comparar medidas" };

const dmy = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export default function ComparePage({ searchParams }: PageProps<"/corpo/comparar">) {
  return (
    <Suspense fallback={<ListSkeleton rows={6} />}>
      <Compare searchParams={searchParams} />
    </Suspense>
  );
}

async function Compare({ searchParams }: { searchParams: PageProps<"/corpo/comparar">["searchParams"] }) {
  const [params, metrics, entries] = await Promise.all([searchParams, listMetrics(), listBodyEntries()]);
  const dates = [...new Set(entries.map((e) => e.measured_on))].sort();
  if (dates.length < 2) {
    return <EmptyState title="Precisa de pelo menos duas datas" text="Registre suas medidas em dias diferentes para comparar a evolução." action={{ href: "/corpo", label: "Registrar medidas" }} />;
  }
  const from = isIsoDate(params.de) && dates.includes(params.de) ? params.de : dates[0]!;
  const to = isIsoDate(params.ate) && dates.includes(params.ate) ? params.ate : dates.at(-1)!;
  const active = metrics.filter((m) => !m.archived_at);
  const rows = compareAt(active.map((m) => m.id), entries, from, to);
  const select = "h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none";

  return (
    <div className="max-w-3xl space-y-5">
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="space-y-1.5 text-sm">
          <span className="block font-medium">De</span>
          <select name="de" defaultValue={from} className={select}>
            {dates.map((d) => <option key={d} value={d}>{dmy(d)}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="block font-medium">Até</span>
          <select name="ate" defaultValue={to} className={select}>
            {dates.map((d) => <option key={d} value={d}>{dmy(d)}</option>)}
          </select>
        </label>
        <button type="submit" className="h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-sm hover:bg-surface-2">Comparar</button>
      </form>

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">Medida</th>
              <th className="px-4 py-2.5 text-right font-medium">{dmy(from)}</th>
              <th className="px-4 py-2.5 text-right font-medium">{dmy(to)}</th>
              <th className="px-4 py-2.5 text-right font-medium">Diferença</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const m = active.find((x) => x.id === r.metricId)!;
              const cell = (e: typeof r.a) =>
                e ? (
                  <>
                    {formatDecimal(e.value)}
                    {e.measured_on !== (e === r.a ? from : to) && <span className="block text-[11px] text-muted">em {dmy(e.measured_on)}</span>}
                  </>
                ) : (
                  <span className="text-muted">—</span>
                );
              return (
                <tr key={r.metricId}>
                  <td className="px-4 py-2.5">{m.name} <span className="text-muted">({m.unit})</span></td>
                  <td className="tabular px-4 py-2.5 text-right">{cell(r.a)}</td>
                  <td className="tabular px-4 py-2.5 text-right">{cell(r.b)}</td>
                  <td className="tabular px-4 py-2.5 text-right font-medium">{r.diff === null ? <span className="text-muted">—</span> : `${formatDiff(r.diff)} ${m.unit}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Quando uma medida não foi registrada no dia exato, usamos o registro mais recente antes dele (indicado embaixo do valor).</p>
    </div>
  );
}
