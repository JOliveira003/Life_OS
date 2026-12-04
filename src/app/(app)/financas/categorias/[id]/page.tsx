import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { countTransactionsUsing, getCategory } from "@/features/finance/queries";
import { deleteCategory, setCategoryArchived } from "@/features/finance/actions";
import { CategoryEditForm } from "@/features/finance/components/category-form";
import { CATEGORY_KIND_LABEL } from "@/features/finance/constants";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Editar categoria" };

export default function EditCategoryPage({ params }: PageProps<"/financas/categorias/[id]">) {
  return (
    <div className="max-w-xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <EditCategory params={params} />
      </Suspense>
    </div>
  );
}

async function EditCategory({ params }: { params: PageProps<"/financas/categorias/[id]">["params"] }) {
  const { id } = await params;
  const [category, used] = await Promise.all([getCategory(id), countTransactionsUsing("category", id)]);
  const archived = Boolean(category.archived_at);
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold">{category.name}</h2>
        <p className="text-sm text-muted">
          Categoria de {CATEGORY_KIND_LABEL[category.kind].toLowerCase()} · {used} {used === 1 ? "lançamento" : "lançamentos"}
        </p>
      </div>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <CategoryEditForm defaults={{ id: category.id, kind: category.kind, name: category.name, color: category.color }} />
      </div>
      <section className="space-y-3 border-t border-line pt-6">
        <h3 className="text-sm font-semibold">{archived ? "Categoria arquivada" : "Arquivar ou excluir"}</h3>
        <p className="text-sm text-muted">
          {used > 0
            ? "Arquivar tira a categoria dos formulários sem mexer nos lançamentos antigos."
            : "Sem lançamentos: pode ser excluída."}
        </p>
        <div className="flex flex-wrap gap-2">
          <form action={setCategoryArchived}>
            <input type="hidden" name="id" value={category.id} />
            <input type="hidden" name="archive" value={archived ? "0" : "1"} />
            <Button type="submit" variant="secondary">
              {archived ? <ArchiveRestore className="size-4" aria-hidden /> : <Archive className="size-4" aria-hidden />}
              {archived ? "Reativar" : "Arquivar"}
            </Button>
          </form>
          {used === 0 && <ConfirmDelete action={deleteCategory} id={category.id} label="Excluir categoria" />}
        </div>
      </section>
      <Link href="/financas/categorias" className="text-sm text-muted hover:text-ink">← Voltar para categorias</Link>
    </>
  );
}
