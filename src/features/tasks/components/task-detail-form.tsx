"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { PRIORITIES } from "@/lib/domain/tasks";
import type { TaskList } from "@/types/database";
import { addSubtask, updateTask } from "../actions";

export function TaskDetailForm({
  defaults,
  lists,
  isSubtask,
  backHref,
}: {
  defaults: { id: string; title: string; notes: string; listId: string; dueDate: string; priority: string };
  lists: Pick<TaskList, "id" | "name">[];
  isSubtask: boolean;
  backHref: string;
}) {
  const [state, action] = useActionState(updateTask, idle);
  const v = state.values ?? defaults;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={defaults.id} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <Notice tone="success">{state.message}</Notice>}
      <TextField label="Tarefa" name="title" defaultValue={v.title} maxLength={200} errors={state.fieldErrors?.title} />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField label="Prazo" name="dueDate" type="date" defaultValue={v.dueDate} errors={state.fieldErrors?.dueDate} />
        <SelectField label="Prioridade" name="priority" defaultValue={v.priority}>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </SelectField>
        {isSubtask ? (
          <input type="hidden" name="listId" value={v.listId} />
        ) : (
          <SelectField label="Lista" name="listId" defaultValue={v.listId}>
            <option value="">Entrada</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </SelectField>
        )}
      </div>
      <TextAreaField label="Anotações" name="notes" defaultValue={v.notes} maxLength={2000} rows={4} placeholder="Detalhes, links, o que for útil." errors={state.fieldErrors?.notes} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={backHref} className={buttonClass("ghost")}>Voltar</Link>
        <SubmitButton pendingLabel="Salvando…">Salvar alterações</SubmitButton>
      </div>
    </form>
  );
}

export function AddSubtaskForm({ parentId }: { parentId: string }) {
  const [state, action] = useActionState(addSubtask, idle);
  return (
    <form key={state.nonce ?? "f"} action={action} className="flex gap-2" noValidate>
      <input type="hidden" name="parentId" value={parentId} />
      <label className="flex-1">
        <span className="sr-only">Nova subtarefa</span>
        <input
          name="title"
          maxLength={200}
          autoComplete="off"
          autoFocus={Boolean(state.nonce)}
          placeholder="Adicionar subtarefa…"
          defaultValue={state.status === "error" ? state.values?.title : ""}
          className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-base text-ink focus:border-accent focus:outline-none sm:text-sm"
        />
        {state.status === "error" && (
          <span className="mt-1 block text-sm text-negative" role="alert">{state.fieldErrors?.title?.[0] ?? state.message}</span>
        )}
      </label>
      <SubmitButton variant="secondary" className="h-10 shrink-0 px-3" pendingLabel="…">
        <Plus className="size-4" aria-hidden />
        <span className="sr-only">Adicionar subtarefa</span>
      </SubmitButton>
    </form>
  );
}
