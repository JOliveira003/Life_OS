import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil, Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listMealLogs, listMealPlan } from "@/features/body/queries";
import { MealStatusButtons } from "@/features/body/components/meal-status";
import { buttonClass } from "@/components/ui/button-styles";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { mealAdherence, type MealStatus } from "@/lib/domain/body";
import { todayIn } from "@/lib/domain/month";
import { describeWeekdays } from "@/lib/domain/routine";
import { addDays } from "@/lib/domain/tasks";
import { weekdayOf, zonedParts } from "@/lib/domain/zoned";

export const metadata: Metadata = { title: "Plano alimentar" };

export default function MealPlanPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={5} />}>
      <MealPlan />
    </Suspense>
  );
}

async function MealPlan() {
  const profile = await requireProfile();
  const today = todayIn(profile.timezone);
  const [items, logs] = await Promise.all([listMealPlan(), listMealLogs(addDays(today, -29), today)]);

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-10 text-center">
        <p className="font-medium">Monte seu plano alimentar</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Cadastre as refeições com horário e o que comer. Depois é só marcar, a cada dia, se seguiu.
        </p>
        <Link href="/corpo/plano/nova" className={buttonClass("primary", "mt-5")}>Adicionar refeição</Link>
      </div>
    );
  }

  const status = new Map(logs.map((l) => [`${l.item_id}:${l.log_date}`, l.status as MealStatus]));
  const withCreated = items.map((i) => ({ ...i, createdDate: zonedParts(new Date(i.created_at), profile.timezone).date }));
  const week = mealAdherence(withCreated, status, today, 7);
  const month = mealAdherence(withCreated, status, today, 30);
  const todayItems = withCreated.filter((i) => i.active && i.weekdays.includes(weekdayOf(today)));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <section aria-labelledby="hoje" className="space-y-3">
        <h2 id="hoje" className="text-base font-semibold">Hoje</h2>
        {todayItems.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma refeição do plano para hoje.</p>
        ) : (
          <ol className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {todayItems.map((i) => {
              const st = status.get(`${i.id}:${today}`) ?? null;
              return (
                <li key={i.id} className="space-y-2 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="tabular w-12 text-sm font-medium text-muted">{i.time_of_day.slice(0, 5)}</span>
                    <span className={cn("flex-1 text-sm font-medium", st === "skipped" && "text-muted line-through")}>{i.title}</span>
                    <MealStatusButtons itemId={i.id} date={today} status={st} label={i.title} />
                  </div>
                  {i.description.trim() && <p className="whitespace-pre-line pl-15 text-sm text-muted">{i.description}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <aside className="space-y-6">
        <section aria-labelledby="adesao" className="space-y-3">
          <h2 id="adesao" className="text-base font-semibold">Quanto do plano você seguiu</h2>
          <div className="grid grid-cols-2 gap-3">
            {([["7 dias", week], ["30 dias", month]] as const).map(([label, a]) => (
              <div key={label} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <p className="text-xs text-muted">Últimos {label}</p>
                <p className="tabular mt-1 text-2xl font-semibold">{a.percent === null ? "—" : `${a.percent}%`}</p>
                <p className="text-xs text-muted">{a.expected} {a.expected === 1 ? "refeição" : "refeições"}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">Seguiu conta inteira; em parte conta metade. O dia de hoje só entra no que você já marcou.</p>
        </section>

        <section aria-labelledby="refeicoes" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="refeicoes" className="text-base font-semibold">Refeições do plano</h2>
            <Link href="/corpo/plano/nova" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
              <Plus className="size-3.5" aria-hidden />
              Nova
            </Link>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {withCreated.map((i) => (
              <li key={i.id} className={cn("flex items-center gap-2 px-4 py-2.5", !i.active && "opacity-60")}>
                <span className="tabular text-xs text-muted">{i.time_of_day.slice(0, 5)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{i.title}</span>
                  <span className="block text-xs text-muted">{i.active ? describeWeekdays(i.weekdays) : "Pausada"}</span>
                </span>
                <Link href={`/corpo/plano/${i.id}`} className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-ink" aria-label={`Editar ${i.title}`}>
                  <Pencil className="size-3.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
