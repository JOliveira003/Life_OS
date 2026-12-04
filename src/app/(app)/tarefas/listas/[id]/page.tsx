import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { listTaskLists } from "@/features/tasks/queries";
import { deleteList } from "@/features/tasks/actions";
import { EditListForm } from "@/features/tasks/components/list-forms";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Editar lista" };

export default function EditListPage({ params }: PageProps<"/tarefas/listas/[id]">) {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Editar lista</h1>
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <EditList params={params} />
      </Suspense>
    </div>
  );
}

async function EditList({ params }: { params: PageProps<"/tarefas/listas/[id]">["params"] }) {
  const { id } = await params;
  const list = (await listTaskLists()).find((l) => l.id === id);
  if (!list) notFound();
  return (
    <>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <EditListForm defaults={{ id: list.id, name: list.name, color: list.color }} />
      </div>
      <section className="space-y-3 border-t border-line pt-6">
        <p className="text-sm text-muted">Excluir a lista não apaga as tarefas: elas voltam para a Entrada.</p>
        <ConfirmDelete action={deleteList} id={list.id} label="Excluir lista" />
      </section>
    </>
  );
}
