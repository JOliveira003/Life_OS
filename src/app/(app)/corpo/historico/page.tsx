import type { Metadata } from "next";
import { Suspense } from "react";
import { X } from "lucide-react";
import { listBodyEntries, listMetrics } from "@/features/body/queries";
import { deleteBodyEntry } from "@/features/body/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { formatDecimal } from "@/lib/domain/body";
import { dayHeading } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Histórico de medidas" };

export default function HistoryPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={5} />}>
      <History />
    </Suspense>
  );
}

async function History() {
  const [metrics, entries] = await Promise.all([listMetrics(), listBodyEntries()]);
  if (entries.length === 0) {
    return <EmptyState title="Nenhum registro ainda" text="Registre suas medidas na Visão geral para montar o histórico." action={{ href: "/corpo", label: "Registrar medidas" }} />;
  }
  const byId = new Map(metrics.map((m) => [m.id, m]));
  const dates = [...new Set(entries.map((e) => e.measured_on))].sort().reverse();
  return (
    <div className="max-w-2xl space-y-5">
      {dates.map((d) => (
        <section key={d} className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
            {dayHeading(d)} de {d.slice(0, 4)}
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {entries
              .filter((e) => e.measured_on === d)
              .sort((a, b) => (byId.get(a.metric_id)?.position ?? 0) - (byId.get(b.metric_id)?.position ?? 0))
              .map((e) => {
                const m = byId.get(e.metric_id);
                return (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="flex-1 text-sm">{m?.name ?? "Medida"}</span>
                    <span className="tabular text-sm font-medium">
                      {formatDecimal(e.value)} <span className="font-normal text-muted">{m?.unit}</span>
                    </span>
                    <form action={deleteBodyEntry}>
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-negative" aria-label={`Apagar registro de ${m?.name ?? "medida"}`}>
                        <X className="size-4" aria-hidden />
                      </button>
                    </form>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
