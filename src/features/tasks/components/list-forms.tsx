"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ColorField } from "@/components/ui/color-field";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PALETTE } from "@/features/finance/constants";
import { idle } from "@/lib/forms";
import { createList, updateList } from "../actions";

export function NewListButton() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createList, idle);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm text-muted hover:bg-surface-2 hover:text-ink">
        <Plus className="size-4" aria-hidden />
        Nova lista
      </button>
    );
  }
  return (
    <form action={action} className="space-y-2 px-1" noValidate>
      <input type="hidden" name="color" value={PALETTE[1]} />
      <TextField label="Nome da lista" name="name" autoFocus maxLength={40} placeholder="Ex.: Casa" defaultValue={state.values?.name} errors={state.fieldErrors?.name} className="[&_label]:sr-only" />
      {state.message && <p className="text-xs text-negative">{state.message}</p>}
      <div className="flex gap-2">
        <SubmitButton className="h-9 flex-1" pendingLabel="Criando…">Criar</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost", "h-9")}>Cancelar</button>
      </div>
    </form>
  );
}

export function EditListForm({ defaults }: { defaults: { id: string; name: string; color: string } }) {
  const [state, action] = useActionState(updateList, idle);
  const v = state.values ?? defaults;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={defaults.id} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <Notice tone="success">{state.message}</Notice>}
      <TextField label="Nome" name="name" defaultValue={v.name} maxLength={40} errors={state.fieldErrors?.name} />
      <ColorField name="color" colors={PALETTE} defaultValue={v.color} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={`/tarefas?lista=${defaults.id}`} className={buttonClass("ghost")}>Voltar</Link>
        <SubmitButton pendingLabel="Salvando…">Salvar</SubmitButton>
      </div>
    </form>
  );
}

export function NewListForm() {
  const [state, action] = useActionState(createList, idle);
  const v = state.values;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Nome" name="name" autoFocus maxLength={40} placeholder="Ex.: Casa, Trabalho, Faculdade" defaultValue={v?.name} errors={state.fieldErrors?.name} />
      <ColorField name="color" colors={PALETTE} defaultValue={v?.color ?? PALETTE[1]} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/tarefas" className={buttonClass("ghost")}>Cancelar</Link>
        <SubmitButton pendingLabel="Criando…">Criar lista</SubmitButton>
      </div>
    </form>
  );
}
