"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ColorField } from "@/components/ui/color-field";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PALETTE } from "@/features/finance/constants";
import { idle } from "@/lib/forms";
import { WEEKDAYS } from "@/lib/domain/routine";
import { saveEvent } from "../actions";

export type EventDefaults = {
  id?: string;
  title: string;
  description: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  repeat: string;
  interval: string;
  weekdays: number[];
  until: string;
  color: string;
  reminder: string;
};

const REMINDERS = [
  ["", "Sem lembrete"],
  ["0", "Na hora"],
  ["10", "10 minutos antes"],
  ["30", "30 minutos antes"],
  ["60", "1 hora antes"],
  ["1440", "1 dia antes"],
] as const;

export function EventForm({ defaults, cancelHref }: { defaults: EventDefaults; cancelHref: string }) {
  const [state, action] = useActionState(saveEvent, idle);
  const v = state.values;
  const val = (k: keyof EventDefaults) => (v ? (v[k] ?? "") : String(defaults[k]));
  const [allDay, setAllDay] = useState(v ? v.allDay === "on" : defaults.allDay);
  const [repeat, setRepeat] = useState(v?.repeat ?? defaults.repeat);
  const days = v ? v.weekdays.split(",").filter(Boolean).map(Number) : defaults.weekdays;
  const f = state.fieldErrors;

  return (
    <form action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Compromisso" name="title" autoFocus={!defaults.id} maxLength={120} placeholder="Ex.: Dentista" defaultValue={val("title")} errors={f?.title} />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allDay" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-[var(--accent)]" />
        Dia inteiro
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <TextField label="Início" name="startDate" type="date" defaultValue={val("startDate")} errors={f?.startDate} />
          {!allDay && <TextField label="Hora" name="startTime" type="time" defaultValue={val("startTime")} errors={f?.startTime} className="w-28" />}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <TextField label="Término" name="endDate" type="date" defaultValue={val("endDate")} errors={f?.endDate} />
          {!allDay && <TextField label="Hora" name="endTime" type="time" defaultValue={val("endTime")} errors={f?.endTime} className="w-28" />}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Repetir" name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
          <option value="none">Não repete</option>
          <option value="daily">Diariamente</option>
          <option value="weekly">Semanalmente</option>
          <option value="monthly">Mensalmente</option>
          <option value="yearly">Anualmente</option>
        </SelectField>
        <SelectField label="Lembrete" name="reminder" defaultValue={val("reminder")} hint="Aparece no Início e na agenda.">
          {REMINDERS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>
      </div>

      {repeat !== "none" && (
        <div className="space-y-4 rounded-[var(--radius-control)] border border-line p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={`Intervalo (a cada quantos ${{ daily: "dias", weekly: "semanas", monthly: "meses", yearly: "anos" }[repeat as "daily"]})`}
              name="interval"
              type="number"
              min={1}
              max={99}
              inputMode="numeric"
              defaultValue={val("interval") || "1"}
              errors={f?.interval}
            />
            <TextField label="Repetir até" name="until" type="date" defaultValue={val("until")} errors={f?.until} hint="Vazio = sem fim" />
          </div>
          {repeat === "weekly" && (
            <fieldset>
              <legend className="text-sm font-medium">Nos dias</legend>
              <div className="mt-1.5 flex gap-1.5">
                {WEEKDAYS.map((d) => (
                  <label key={d.value} className="cursor-pointer" title={d.label}>
                    <input type="checkbox" name="weekdays" value={d.value} defaultChecked={days.includes(d.value)} className="peer sr-only" />
                    <span className="grid size-9 place-items-center rounded-full border border-line-strong text-sm text-muted peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                      {d.short}
                      <span className="sr-only">{d.label}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">Sem dia marcado, repete no mesmo dia da semana do início.</p>
            </fieldset>
          )}
        </div>
      )}

      <ColorField name="color" colors={PALETTE} defaultValue={val("color")} />
      <TextAreaField label="Descrição" name="description" rows={3} maxLength={2000} defaultValue={val("description")} errors={f?.description} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonClass("ghost")}>Cancelar</Link>
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar alterações" : "Criar compromisso"}</SubmitButton>
      </div>
    </form>
  );
}
