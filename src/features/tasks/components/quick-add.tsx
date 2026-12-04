"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { idle } from "@/lib/forms";
import { PRIORITIES } from "@/lib/domain/tasks";
import { createQuickTask } from "../actions";

export function QuickAddTask({ listId, defaultDue }: { listId: string | null; defaultDue: string }) {
  const [state, action] = useActionState(createQuickTask, idle);
  const v = state.values;
  const control =
    "h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-2.5 text-sm text-ink focus:border-accent focus:outline-none";
  return (
    <form key={state.nonce ?? "f"} action={action} className="space-y-2 rounded-[var(--radius-card)] border border-line bg-surface p-3" noValidate>
      <input type="hidden" name="listId" value={listId ?? ""} />
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Nova tarefa</span>
          <input
            name="title"
            required
            maxLength={200}
            autoComplete="off"
            autoFocus={Boolean(state.nonce)}
            placeholder="Adicionar tarefa…"
            defaultValue={state.status === "error" ? v?.title : ""}
            aria-invalid={Boolean(state.fieldErrors?.title)}
            className={`${control} w-full px-3 text-base sm:text-sm`}
          />
        </label>
        <SubmitButton className="shrink-0 px-3" pendingLabel="…">
          <Plus className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Adicionar</span>
        </SubmitButton>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-1.5 text-xs text-muted">
          Prazo
          <input type="date" name="dueDate" defaultValue={v?.dueDate ?? defaultDue} className={control} />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <span className="sr-only">Prioridade</span>
          <select name="priority" defaultValue={v?.priority ?? "0"} className={control}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </label>
      </div>
      {state.status === "error" && (
        <p className="text-sm text-negative" role="alert">{state.fieldErrors?.title?.[0] ?? state.fieldErrors?.dueDate?.[0] ?? state.message}</p>
      )}
    </form>
  );
}
