import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listGoals } from "@/features/goals/queries";
import { GoalCard } from "@/features/goals/components/goal-card";
import { buttonClass } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Metas" };

export default function GoalsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Metas</h1>
        <Link href="/metas/nova" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden />
          Nova meta
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Goals />
      </Suspense>
    </div>
  );
}

async function Goals() {
  const [profile, goals] = await Promise.all([requireProfile(), listGoals()]);
  const today = todayIn(profile.timezone);
  const open = goals.filter((g) => !g.completed_at);
  const done = goals.filter((g) => g.completed_at);
  if (goals.length === 0) {
    return (
      <EmptyState
        title="Nenhuma meta ainda"
        text="Defina um objetivo — juntar para uma compra, uma viagem, terminar um curso — e acompanhe quanto falta."
        action={{ href: "/metas/nova", label: "Criar primeira meta" }}
      />
    );
  }
  return (
    <div className="space-y-8">
      {open.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {open.map((g) => <GoalCard key={g.id} goal={g} today={today} />)}
        </div>
      ) : (
        <p className="text-sm text-muted">Todas as suas metas estão concluídas. Que tal a próxima?</p>
      )}
      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted hover:text-ink">Concluídas ({done.length})</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((g) => <GoalCard key={g.id} goal={g} today={today} />)}
          </div>
        </details>
      )}
    </div>
  );
}
