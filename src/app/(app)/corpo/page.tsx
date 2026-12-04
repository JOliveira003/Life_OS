import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireProfile } from "@/features/auth/session";
import { listBodyEntries, listMetrics } from "@/features/body/queries";
import { addDefaultMetrics } from "@/features/body/actions";
import { EntryForm } from "@/features/body/components/forms";
import { LineChart } from "@/features/body/components/line-chart";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { formatDecimal, formatDiff, latestChange } from "@/lib/domain/body";
import { todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Corpo" };

const dmy = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;

export default function BodyPage({ searchParams }: PageProps<"/corpo">) {
  return (
    <Suspense fallback={<ListSkeleton rows={4} />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/corpo">["searchParams"] }) {
  const [profile, params, metrics, entries] = await Promise.all([requireProfile(), searchParams, listMetrics(), listBodyEntries()]);
  const today = todayIn(profile.timezone);
  const active = metrics.filter((m) => !m.archived_at);

  if (active.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-10 text-center">
        <p className="font-medium">Acompanhe peso e medidas</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Comece com as medidas mais comuns (peso, cintura, quadril, peito, braço, coxa, panturrilha e % de gordura) ou crie as suas.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <form action={addDefaultMetrics}>
            <SubmitButton pendingLabel="Criando…">Usar medidas padrão</SubmitButton>
          </form>
          <Link href="/corpo/medidas" className={buttonClass("secondary")}>Criar as minhas</Link>
        </div>
      </div>
    );
  }

  const selectedId = typeof params.medida === "string" && active.some((m) => m.id === params.medida) ? params.medida : (active.find((m) => m.name.toLowerCase() === "peso") ?? active[0]!).id;
  const selected = active.find((m) => m.id === selectedId)!;
  const points = entries.filter((e) => e.metric_id === selectedId).map((e) => ({ date: e.measured_on, value: e.value }));

  return (
    <div className="space-y-8">
      <section aria-label="Últimos registros" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {active.map((m) => {
          const c = latestChange(entries, m.id);
          return (
            <Link
              key={m.id}
              href={`/corpo?medida=${m.id}`}
              className={cn("rounded-[var(--radius-card)] border bg-surface p-4 transition-colors hover:border-line-strong", m.id === selectedId ? "border-accent" : "border-line")}
            >
              <p className="truncate text-xs text-muted">{m.name}</p>
              <p className="tabular mt-1 text-xl font-semibold">
                {c.latest ? formatDecimal(c.latest.value) : "—"}
                <span className="ml-1 text-sm font-normal text-muted">{m.unit}</span>
              </p>
              <p className="tabular text-xs text-muted">
                {c.latest ? dmy(c.latest.measured_on) : "sem registro"}
                {c.diff !== null && ` · ${formatDiff(c.diff)} ${m.unit}`}
              </p>
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="evolucao" className="space-y-3">
        <h2 id="evolucao" className="text-base font-semibold">Evolução: {selected.name}</h2>
        <LineChart points={points} unit={selected.unit} name={selected.name} />
      </section>

      <section aria-labelledby="registrar" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
        <h2 id="registrar" className="mb-4 text-base font-semibold">Registrar medidas</h2>
        <EntryForm
          today={today}
          metrics={active.map((m) => {
            const last = latestChange(entries, m.id).latest;
            return { id: m.id, name: m.name, unit: m.unit, last: last ? formatDecimal(last.value) : null };
          })}
        />
      </section>
    </div>
  );
}
