"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { idle } from "@/lib/forms";
import { GOAL_CATEGORIES } from "@/lib/domain/goals";
import { addContribution, addMilestone, createGoal, updateGoal } from "../actions";

export function NewGoalForm() {
  const [state, action] = useActionState(createGoal, idle);
  const v = state.values;
  const [kind, setKind] = useState<"amount" | "milestones">((v?.kind as "amount" | "milestones") ?? "amount");
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Qual é a meta?" name="title" autoFocus maxLength={100} placeholder="Ex.: Comprar um computador" defaultValue={v?.title} errors={state.fieldErrors?.title} />
      <SelectField label="Categoria" name="category" defaultValue={v?.category ?? "purchase"} errors={state.fieldErrors?.category}>
        {GOAL_CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </SelectField>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Como medir o progresso</legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {([
            ["amount", "Por valor", "Juntar um valor em dinheiro, com aportes."],
            ["milestones", "Por etapas", "Uma lista de passos para concluir."],
          ] as const).map(([value, label, text]) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer rounded-[var(--radius-control)] border p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                kind === value ? "border-accent bg-accent-soft" : "border-line-strong",
              )}
            >
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
              <span className="block font-medium">{label}</span>
              <span className="block text-muted">{text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "amount" && (
        <div className="grid gap-5 sm:grid-cols-3">
          <MoneyField label="Valor da meta" name="target" defaultValue={v?.target} errors={state.fieldErrors?.target} />
          <MoneyField label="Já guardado" name="initialSaved" defaultValue={v?.initialSaved} errors={state.fieldErrors?.initialSaved} hint="Opcional" />
          <MoneyField label="Aporte por mês" name="monthlyPlan" defaultValue={v?.monthlyPlan} errors={state.fieldErrors?.monthlyPlan} hint="Opcional" />
        </div>
      )}
      <TextField label="Prazo" name="deadline" type="date" defaultValue={v?.deadline} errors={state.fieldErrors?.deadline} hint="Opcional, mas ajuda a calcular quanto guardar por mês." />
      <TextAreaField label="Anotações" name="notes" rows={3} maxLength={2000} defaultValue={v?.notes} errors={state.fieldErrors?.notes} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/metas" className={buttonClass("ghost")}>Cancelar</Link>
        <SubmitButton pendingLabel="Criando…">Criar meta</SubmitButton>
      </div>
    </form>
  );
}

export function EditGoalForm({
  defaults,
}: {
  defaults: { id: string; kind: "amount" | "milestones"; title: string; category: string; target: string; monthlyPlan: string; deadline: string; notes: string };
}) {
  const [state, action] = useActionState(updateGoal, idle);
  const v = state.values ?? defaults;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={defaults.id} />
      <input type="hidden" name="kind" value={defaults.kind} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <Notice tone="success">{state.message}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Meta" name="title" maxLength={100} defaultValue={v.title} errors={state.fieldErrors?.title} />
        <SelectField label="Categoria" name="category" defaultValue={v.category}>
          {GOAL_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </SelectField>
      </div>
      <div className={cn("grid gap-5", defaults.kind === "amount" ? "sm:grid-cols-3" : "sm:grid-cols-1")}>
        {defaults.kind === "amount" && (
          <>
            <MoneyField label="Valor da meta" name="target" defaultValue={v.target} errors={state.fieldErrors?.target} />
            <MoneyField label="Aporte por mês" name="monthlyPlan" defaultValue={v.monthlyPlan} errors={state.fieldErrors?.monthlyPlan} hint="Opcional" />
          </>
        )}
        <TextField label="Prazo" name="deadline" type="date" defaultValue={v.deadline} errors={state.fieldErrors?.deadline} />
      </div>
      <TextAreaField label="Anotações" name="notes" rows={3} maxLength={2000} defaultValue={v.notes} errors={state.fieldErrors?.notes} />
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Salvando…">Salvar alterações</SubmitButton>
      </div>
    </form>
  );
}

export function ContributionForm({ goalId, today }: { goalId: string; today: string }) {
  const [state, action] = useActionState(addContribution, idle);
  const v = state.values;
  const [direction, setDirection] = useState(v?.direction ?? "in");
  return (
    <form key={state.nonce ?? "f"} action={action} className="space-y-3 rounded-[var(--radius-card)] border border-line bg-surface p-4" noValidate>
      <input type="hidden" name="goalId" value={goalId} />
      <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-line-strong bg-surface-2 p-1 text-sm">
        {([["in", "Guardar"], ["out", "Retirar"]] as const).map(([value, label]) => (
          <label key={value} className={cn("cursor-pointer rounded-[6px] py-1.5 text-center", direction === value ? "bg-surface font-medium shadow-[0_0_0_1px_var(--line)]" : "text-muted")}>
            <input type="radio" name="direction" value={value} checked={direction === value} onChange={() => setDirection(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
        <MoneyField label="Valor" name="amount" defaultValue={state.status === "error" ? v?.amount : ""} errors={state.fieldErrors?.amount} />
        <TextField label="Data" name="contributedOn" type="date" defaultValue={v?.contributedOn ?? today} errors={state.fieldErrors?.contributedOn} />
      </div>
      <TextField label="Observação" name="note" maxLength={140} placeholder="Opcional" defaultValue={state.status === "error" ? v?.note : ""} errors={state.fieldErrors?.note} />
      {state.status === "error" && state.message && <p className="text-sm text-negative" role="alert">{state.message}</p>}
      <SubmitButton className="w-full" pendingLabel="Salvando…">{direction === "out" ? "Registrar retirada" : "Registrar aporte"}</SubmitButton>
    </form>
  );
}

export function MilestoneForm({ goalId }: { goalId: string }) {
  const [state, action] = useActionState(addMilestone, idle);
  return (
    <form key={state.nonce ?? "f"} action={action} className="flex gap-2" noValidate>
      <input type="hidden" name="goalId" value={goalId} />
      <label className="flex-1">
        <span className="sr-only">Nova etapa</span>
        <input
          name="title"
          maxLength={140}
          autoComplete="off"
          autoFocus={Boolean(state.nonce)}
          placeholder="Adicionar etapa…"
          defaultValue={state.status === "error" ? state.values?.title : ""}
          className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-base text-ink focus:border-accent focus:outline-none sm:text-sm"
        />
        {state.status === "error" && <span className="mt-1 block text-sm text-negative">{state.fieldErrors?.title?.[0] ?? state.message}</span>}
      </label>
      <SubmitButton variant="secondary" className="h-10 shrink-0 px-3" pendingLabel="…">
        <Plus className="size-4" aria-hidden />
        <span className="sr-only">Adicionar etapa</span>
      </SubmitButton>
    </form>
  );
}
