"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { WEEKDAYS } from "@/lib/domain/routine";
import { saveBodyEntries, saveMealItem, saveMetric } from "../actions";

/** Registrar várias medidas de um dia. Campos vazios são ignorados. */
export function EntryForm({
  today,
  metrics,
}: {
  today: string;
  metrics: { id: string; name: string; unit: string; last: string | null }[];
}) {
  const [state, action] = useActionState(saveBodyEntries, idle);
  const v = state.status === "error" ? state.values : undefined;
  return (
    <form key={state.nonce ?? "f"} action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <Notice tone="success">{state.message}</Notice>}
      <TextField label="Data" name="date" type="date" max={today} defaultValue={v?.date ?? state.values?.date ?? today} errors={state.fieldErrors?.date} className="max-w-48" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map((m) => (
          <TextField
            key={m.id}
            label={`${m.name} (${m.unit})`}
            name={`m_${m.id}`}
            inputMode="decimal"
            autoComplete="off"
            placeholder={m.last ?? "—"}
            defaultValue={v?.[`m_${m.id}`]}
            errors={state.fieldErrors?.[`m_${m.id}`]}
          />
        ))}
      </div>
      <p className="text-xs text-muted">Preencha só o que mediu. O valor cinza é o último registro. Registrar de novo no mesmo dia substitui o valor.</p>
      <SubmitButton pendingLabel="Salvando…">Registrar</SubmitButton>
    </form>
  );
}

export function MetricForm({ defaults }: { defaults?: { id: string; name: string; unit: string } }) {
  const [state, action] = useActionState(saveMetric, idle);
  const v = state.values ?? defaults;
  return (
    <form key={state.nonce ?? "f"} action={action} className="space-y-3" noValidate>
      {defaults && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <div className="grid grid-cols-[1fr_7rem_auto] items-start gap-2">
        <TextField label="Nome" name="name" maxLength={40} placeholder="Ex.: Pescoço" defaultValue={v?.name} errors={state.fieldErrors?.name} />
        <TextField label="Unidade" name="unit" maxLength={10} placeholder="cm" defaultValue={v?.unit} errors={state.fieldErrors?.unit} />
        <SubmitButton variant={defaults ? "secondary" : "primary"} className="mt-[26px]" pendingLabel="…">
          {defaults ? "Salvar" : "Adicionar"}
        </SubmitButton>
      </div>
      {state.status === "success" && <p className="text-sm text-accent" role="status">{state.message}</p>}
    </form>
  );
}

export function MealForm({
  defaults,
}: {
  defaults: { id?: string; title: string; time: string; description: string; weekdays: number[]; active: boolean };
}) {
  const [state, action] = useActionState(saveMealItem, idle);
  const v = state.values;
  const days = v ? v.weekdays.split(",").filter(Boolean).map(Number) : defaults.weekdays;
  return (
    <form action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <TextField label="Refeição" name="title" autoFocus={!defaults.id} maxLength={60} placeholder="Ex.: Café da manhã" defaultValue={v?.title ?? defaults.title} errors={state.fieldErrors?.title} />
        <TextField label="Horário" name="time" type="time" defaultValue={v?.time ?? defaults.time} errors={state.fieldErrors?.time} />
      </div>
      <TextAreaField
        label="O que comer"
        name="description"
        rows={4}
        maxLength={1000}
        placeholder={"Ex.: 2 ovos mexidos\n1 fatia de pão integral\n1 fruta"}
        defaultValue={v?.description ?? defaults.description}
        errors={state.fieldErrors?.description}
        hint="Copie do seu plano (por exemplo, o do nutricionista)."
      />
      <fieldset>
        <legend className="text-sm font-medium">Dias</legend>
        <div className="mt-1.5 flex gap-1.5">
          {WEEKDAYS.map((d) => (
            <label key={d.value} className="cursor-pointer" title={d.label}>
              <input type="checkbox" name="weekdays" value={d.value} defaultChecked={days.includes(d.value)} className="peer sr-only" />
              <span className="grid size-10 place-items-center rounded-full border border-line-strong text-sm text-muted peer-checked:border-accent peer-checked:bg-accent peer-checked:font-medium peer-checked:text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                {d.short}
                <span className="sr-only">{d.label}</span>
              </span>
            </label>
          ))}
        </div>
        {state.fieldErrors?.weekdays && <p className="mt-1.5 text-sm text-negative">{state.fieldErrors.weekdays[0]}</p>}
      </fieldset>
      {defaults.id && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={v ? v.active === "on" : defaults.active} className="size-4 accent-[var(--accent)]" />
          Ativa (desmarque para pausar sem perder o histórico)
        </label>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/corpo/plano" className={buttonClass("ghost")}>Cancelar</Link>
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar" : "Adicionar ao plano"}</SubmitButton>
      </div>
    </form>
  );
}
