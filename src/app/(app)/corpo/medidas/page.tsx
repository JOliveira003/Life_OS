import type { Metadata } from "next";
import { Suspense } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { listMetrics } from "@/features/body/queries";
import { addDefaultMetrics, deleteMetric, setMetricArchived } from "@/features/body/actions";
import { MetricForm } from "@/features/body/components/forms";
import { SubmitButton } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { DEFAULT_METRICS } from "@/lib/domain/body";

export const metadata: Metadata = { title: "Medidas" };

export default function MetricsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={5} />}>
      <Metrics />
    </Suspense>
  );
}

async function Metrics() {
  const metrics = await listMetrics();
  const active = metrics.filter((m) => !m.archived_at);
  const archived = metrics.filter((m) => m.archived_at);
  const names = new Set(active.map((m) => m.name.toLowerCase()));
  const missing = DEFAULT_METRICS.filter((d) => !names.has(d.name.toLowerCase()));

  return (
    <div className="max-w-2xl space-y-8">
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Nova medida</h2>
        <MetricForm />
        {missing.length > 0 && (
          <form action={addDefaultMetrics} className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <span>Faltam algumas padrão: {missing.map((m) => m.name).join(", ")}.</span>
            <SubmitButton variant="secondary" className="h-9" pendingLabel="Adicionando…">Adicionar padrão</SubmitButton>
          </form>
        )}
      </section>

      {active.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Suas medidas</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {active.map((m) => (
              <li key={m.id} className="space-y-2 px-4 py-3">
                <MetricForm defaults={{ id: m.id, name: m.name, unit: m.unit }} />
                <form action={setMetricArchived}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="archive" value="1" />
                  <button type="submit" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
                    <Archive className="size-3.5" aria-hidden />
                    Arquivar (some dos formulários, mantém o histórico)
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {archived.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-muted">Arquivadas</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {archived.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="flex-1 text-sm">{m.name} <span className="text-muted">({m.unit})</span></span>
                <form action={setMetricArchived}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="archive" value="0" />
                  <button type="submit" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
                    <ArchiveRestore className="size-4" aria-hidden />
                    Reativar
                  </button>
                </form>
                <ConfirmDelete action={deleteMetric} id={m.id} label="Excluir com histórico" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
