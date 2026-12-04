"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { WEEKDAYS } from "@/lib/domain/routine";
import { saveRoutineItem } from "../actions";

export function RoutineForm({
  defaults,
}: {
  defaults: { id?: string; title: string; time: string; duration: string; weekdays: number[]; active: boolean };
}) {
  const [state, action] = useActionState(saveRoutineItem, idle);
  const v = state.values;
  const days = v ? v.weekdays.split(",").filter(Boolean).map(Number) : defaults.weekdays;
  return (
    <form action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Atividade" name="title" autoFocus={!defaults.id} maxLength={80} placeholder="Ex.: Exercícios" defaultValue={v?.title ?? defaults.title} errors={state.fieldErrors?.title} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Horário" name="time" type="time" defaultValue={v?.time ?? defaults.time} errors={state.fieldErrors?.time} />
        <TextField label="Duração (minutos)" name="duration" type="number" min={1} max={1440} inputMode="numeric" placeholder="Opcional" defaultValue={v?.duration ?? defaults.duration} errors={state.fieldErrors?.duration} />
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">Dias</legend>
        <div className="mt-1.5 flex gap-1.5">
          {WEEKDAYS.map((d) => (
            <label key={d.value} className="cursor-pointer" title={d.label}>
              <input type="checkbox" name="weekdays" value={d.value} defaultChecked={days.includes(d.value)} className="peer sr-only" />
              <span className="grid size-10 place-items-center rounded-full border border-line-strong text-sm text-muted transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:font-medium peer-checked:text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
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
        <Link href="/rotina" className={buttonClass("ghost")}>Cancelar</Link>
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar" : "Adicionar à rotina"}</SubmitButton>
      </div>
    </form>
  );
}
