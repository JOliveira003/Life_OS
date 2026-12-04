import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { listRoutineItems } from "@/features/routine/queries";
import { deleteRoutineItem } from "@/features/routine/actions";
import { RoutineForm } from "@/features/routine/components/routine-form";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Editar atividade" };

export default function EditRoutineItemPage({ params }: PageProps<"/rotina/[id]">) {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Editar atividade</h1>
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}

async function Edit({ params }: { params: PageProps<"/rotina/[id]">["params"] }) {
  const { id } = await params;
  const item = (await listRoutineItems()).find((i) => i.id === id);
  if (!item) notFound();
  return (
    <>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <RoutineForm
          defaults={{
            id: item.id,
            title: item.title,
            time: item.time_of_day.slice(0, 5),
            duration: item.duration_min ? String(item.duration_min) : "",
            weekdays: item.weekdays,
            active: item.active,
          }}
        />
      </div>
      <div className="space-y-2 border-t border-line pt-6">
        <p className="text-sm text-muted">Excluir apaga também o histórico desta atividade. Para manter o histórico, desmarque “Ativa”.</p>
        <ConfirmDelete action={deleteRoutineItem} id={item.id} label="Excluir atividade" />
      </div>
    </>
  );
}
