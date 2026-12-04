import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil, Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listRoutineItems, listRoutineLogs } from "@/features/routine/queries";
import { addExampleRoutine } from "@/features/routine/actions";
import { RoutineCheck } from "@/features/routine/components/routine-check";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { todayIn } from "@/lib/domain/month";
import { longDate } from "@/lib/domain/time";
import { consistency, describeWeekdays, scheduledOn } from "@/lib/domain/routine";
import { addDays } from "@/lib/domain/tasks";
import { zonedParts } from "@/lib/domain/zoned";

export const metadata: Metadata = { title: "Rotina" };

export default function RoutinePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Rotina</h1>
        <Link href="/rotina/novo" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden />
          Nova atividade
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <Routine />
      </Suspense>
    </div>
  );
}

async function Routine() {
  const profile = await requireProfile();
  const today = todayIn(profile.timezone);
  const [items, logs] = await Promise.all([listRoutineItems(), listRoutineLogs(addDays(today, -29), today)]);

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-10 text-center">
        <p className="font-medium">Monte sua rotina</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Atividades com horário e dias da semana. Marque o que fez a cada dia e acompanhe sua consistência.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/rotina/novo" className={buttonClass("primary")}>Adicionar atividade</Link>
          <form action={addExampleRoutine}>
            <SubmitButton variant="secondary" pendingLabel="Criando…">Começar com um exemplo</SubmitButton>
          </form>
        </div>
        <p className="mt-3 text-xs text-muted">O exemplo cria 7 atividades em dias úteis (acordar, exercícios, trabalho…). Dá para editar ou apagar depois.</p>
      </div>
    );
  }

  const doneKeys = new Set(logs.map((l) => `${l.item_id}:${l.log_date}`));
  const withCreated = items.map((i) => ({ ...i, createdDate: zonedParts(new Date(i.created_at), profile.timezone).date }));
  const active = withCreated.filter((i) => i.active);
  const week = consistency(active, doneKeys, today, 7);
  const month = consistency(active, doneKeys, today, 30);
  const todayItems = active.filter((i) => scheduledOn(i, today));
  const doneToday = todayItems.filter((i) => doneKeys.has(`${i.id}:${today}`)).length;
  const last7 = Array.from({ length: 7 }, (_, k) => addDays(today, k - 6));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <section aria-labelledby="hoje" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="hoje" className="text-base font-semibold">Hoje</h2>
          <p className="text-sm capitalize text-muted">{longDate(new Date(), profile.timezone)}</p>
        </div>
        {todayItems.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-5 text-sm text-muted">Nada na rotina para hoje.</p>
        ) : (
          <>
            <p className="text-sm text-muted">{doneToday} de {todayItems.length} feitas</p>
            <ol className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              {todayItems.map((i) => {
                const done = doneKeys.has(`${i.id}:${today}`);
                return (
                  <li key={i.id} className="flex items-center gap-4 px-4 py-3">
                    <span className="tabular w-12 text-sm font-medium text-muted">{i.time_of_day.slice(0, 5)}</span>
                    <span className={cn("flex-1 text-sm", done && "text-muted line-through")}>
                      {i.title}
                      {i.duration_min && <span className="ml-2 text-xs text-muted no-underline">{i.duration_min} min</span>}
                    </span>
                    <RoutineCheck itemId={i.id} date={today} done={done} label={i.title} />
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      <aside className="space-y-6">
        <section aria-labelledby="consistencia" className="space-y-3">
          <h2 id="consistencia" className="text-base font-semibold">Consistência</h2>
          <div className="grid grid-cols-2 gap-3">
            {[["7 dias", week], ["30 dias", month]].map(([label, c]) => {
              const v = c as ReturnType<typeof consistency>;
              return (
                <div key={label as string} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
                  <p className="text-xs text-muted">Últimos {label as string}</p>
                  <p className="tabular mt-1 text-2xl font-semibold">{v.percent === null ? "—" : `${v.percent}%`}</p>
                  <p className="tabular text-xs text-muted">{v.done} de {v.expected}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="atividades" className="space-y-3">
          <h2 id="atividades" className="text-base font-semibold">Atividades</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {withCreated.map((i) => (
              <li key={i.id} className={cn("px-4 py-3", !i.active && "opacity-60")}>
                <div className="flex items-center gap-2">
                  <span className="tabular text-xs text-muted">{i.time_of_day.slice(0, 5)}</span>
                  <span className="flex-1 truncate text-sm font-medium">{i.title}</span>
                  <Link href={`/rotina/${i.id}`} className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-ink" aria-label={`Editar ${i.title}`}>
                    <Pencil className="size-3.5" aria-hidden />
                  </Link>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">{i.active ? describeWeekdays(i.weekdays) : "Pausada"}</span>
                  <span className="flex gap-1" aria-label="Últimos 7 dias">
                    {last7.map((d) => {
                      const planned = scheduledOn(i, d) && d >= i.createdDate;
                      const ok = doneKeys.has(`${i.id}:${d}`);
                      return (
                        <span
                          key={d}
                          title={`${d.slice(8)}/${d.slice(5, 7)}: ${ok ? "feito" : planned ? "não feito" : "não previsto"}`}
                          className={cn("size-2.5 rounded-full", ok ? "bg-accent" : planned ? "bg-line-strong" : "bg-surface-2")}
                        />
                      );
                    })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Bolinhas: últimos 7 dias. Verde = feito, cinza = previsto e não feito.</p>
        </section>
      </aside>
    </div>
  );
}
