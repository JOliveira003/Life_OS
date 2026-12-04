"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ColorField } from "@/components/ui/color-field";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import type { CategoryKind } from "@/types/database";
import { PALETTE } from "../constants";
import { saveCategory } from "../actions";

/** Criação rápida dentro da lista de categorias. */
export function QuickCategoryForm({ kind }: { kind: CategoryKind }) {
  const [state, action] = useActionState(saveCategory, idle);
  return (
    <form action={action} className="space-y-2" noValidate key={state.nonce ?? "form"}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="color" value={kind === "income" ? PALETTE[0] : PALETTE[7]} />
      <div className="flex items-start gap-2">
        <TextField
          label={kind === "income" ? "Nova categoria de receita" : "Nova categoria de despesa"}
          name="name"
          maxLength={40}
          placeholder={kind === "income" ? "Ex.: Freelas" : "Ex.: Pets"}
          defaultValue={state.status === "error" ? state.values?.name : ""}
          errors={state.fieldErrors?.name}
          className="flex-1 [&_label]:sr-only"
        />
        <SubmitButton variant="secondary" pendingLabel="…" className="shrink-0 px-3">
          <Plus className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Adicionar</span>
        </SubmitButton>
      </div>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <p className="text-sm text-accent" role="status">{state.message}</p>}
    </form>
  );
}

export function CategoryEditForm({
  defaults,
}: {
  defaults: { id: string; kind: CategoryKind; name: string; color: string };
}) {
  const [state, action] = useActionState(saveCategory, idle);
  const v = state.values ?? defaults;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={defaults.id} />
      <input type="hidden" name="kind" value={defaults.kind} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Nome" name="name" defaultValue={v.name} maxLength={40} errors={state.fieldErrors?.name} />
      <ColorField name="color" colors={PALETTE} defaultValue={v.color} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/financas/categorias" className={buttonClass("ghost")}>
          Cancelar
        </Link>
        <SubmitButton pendingLabel="Salvando…">Salvar alterações</SubmitButton>
      </div>
    </form>
  );
}
