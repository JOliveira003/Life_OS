import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { listMealPlan } from "@/features/body/queries";
import { deleteMealItem } from "@/features/body/actions";
import { MealForm } from "@/features/body/components/forms";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Editar refeição" };

export default function EditMealPage({ params }: PageProps<"/corpo/plano/[id]">) {
  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-lg font-semibold">Editar refeição</h2>
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}

async function Edit({ params }: { params: PageProps<"/corpo/plano/[id]">["params"] }) {
  const { id } = await params;
  const item = (await listMealPlan()).find((i) => i.id === id);
  if (!item) notFound();
  return (
    <>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <MealForm defaults={{ id: item.id, title: item.title, time: item.time_of_day.slice(0, 5), description: item.description, weekdays: item.weekdays, active: item.active }} />
      </div>
      <div className="space-y-2 border-t border-line pt-6">
        <p className="text-sm text-muted">Excluir apaga também o histórico desta refeição. Para manter, desmarque “Ativa”.</p>
        <ConfirmDelete action={deleteMealItem} id={item.id} label="Excluir refeição" />
      </div>
    </>
  );
}
