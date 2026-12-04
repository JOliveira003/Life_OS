import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { listCategories } from "@/features/finance/queries";
import { addSuggestedCategories } from "@/features/finance/actions";
import { QuickCategoryForm } from "@/features/finance/components/category-form";
import { CATEGORY_KIND_LABEL, SUGGESTED_CATEGORIES } from "@/features/finance/constants";
import { SubmitButton } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import type { Category, CategoryKind } from "@/types/database";

export const metadata: Metadata = { title: "Categorias" };

export default function CategoriesPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={6} />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  const categories = await listCategories();
  const active = categories.filter((c) => !c.archived_at);
  const archived = categories.filter((c) => c.archived_at);
  const names = new Set(active.map((c) => `${c.kind}:${c.name.toLowerCase()}`));
  const missingSuggestions = SUGGESTED_CATEGORIES.filter((s) => !names.has(`${s.kind}:${s.name.toLowerCase()}`));

  return (
    <div className="space-y-8">
      {missingSuggestions.length > 0 && (
        <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:flex-row sm:items-center">
          <Sparkles className="size-5 shrink-0 text-accent" aria-hidden />
          <p className="flex-1 text-sm">
            <span className="font-medium">{active.length === 0 ? "Quer começar com categorias prontas?" : "Faltam algumas categorias comuns."}</span>{" "}
            <span className="text-muted">
              {missingSuggestions.map((s) => s.name).slice(0, 6).join(", ")}
              {missingSuggestions.length > 6 ? ` e mais ${missingSuggestions.length - 6}` : ""}. Você pode renomear ou arquivar depois.
            </span>
          </p>
          <form action={addSuggestedCategories}>
            <SubmitButton variant="secondary" pendingLabel="Adicionando…">Adicionar sugeridas</SubmitButton>
          </form>
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        {(["expense", "income"] as CategoryKind[]).map((kind) => (
          <section key={kind} aria-labelledby={`cat-${kind}`} className="space-y-3">
            <h2 id={`cat-${kind}`} className="text-base font-semibold">{CATEGORY_KIND_LABEL[kind]}</h2>
            <CategoryList categories={active.filter((c) => c.kind === kind)} />
            <QuickCategoryForm kind={kind} />
          </section>
        ))}
      </div>

      {archived.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted hover:text-ink">Arquivadas ({archived.length})</summary>
          <div className="mt-3 max-w-md opacity-75">
            <CategoryList categories={archived} />
          </div>
        </details>
      )}
    </div>
  );
}

function CategoryList({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return <p className="text-sm text-muted">Nenhuma ainda.</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      {categories.map((c) => (
        <li key={c.id}>
          <Link href={`/financas/categorias/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2/60">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
            <span className="flex-1 truncate text-sm">{c.name}</span>
            <ChevronRight className="size-4 text-muted" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
