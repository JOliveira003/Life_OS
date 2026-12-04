"use client";

import { useActionState, useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { idle, type FormState } from "@/lib/forms";
import type { ThemePreference } from "@/types/database";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

const THEMES: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "system", label: "Automático", Icon: Monitor },
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Escuro", Icon: Moon },
];

function applyTheme(theme: string | undefined) {
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  else if (theme === "system") delete document.documentElement.dataset.theme;
}

export function ProfileForm({
  action,
  defaults,
  brazilTimezones,
  otherTimezones,
  submitLabel,
  detectTimezone = false,
}: {
  action: Action;
  defaults: { fullName: string; timezone: string; theme: ThemePreference };
  brazilTimezones: ReadonlyArray<{ id: string; label: string }>;
  otherTimezones: string[];
  submitLabel: string;
  /** No onboarding, sugere o fuso do aparelho em vez do padrão. */
  detectTimezone?: boolean;
}) {
  const [state, formAction] = useActionState(action, idle);
  const values = state.values ?? defaults;
  const [timezone, setTimezone] = useState(values.timezone);
  const [theme, setTheme] = useState<ThemePreference>(values.theme as ThemePreference);

  useEffect(() => {
    if (!detectTimezone) return;
    const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const known = brazilTimezones.some((t) => t.id === device) || otherTimezones.includes(device);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o fuso do aparelho só existe no navegador
    if (known) setTimezone(device);
  }, [detectTimezone, brazilTimezones, otherTimezones]);

  // Aplica o tema assim que for salvo, sem recarregar.
  useEffect(() => {
    if (state.status === "success") applyTheme(state.values?.theme);
  }, [state]);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && state.message && <Notice tone="success">{state.message}</Notice>}

      <TextField
        label="Como quer ser chamado"
        name="fullName"
        autoComplete="name"
        required
        maxLength={80}
        defaultValue={values.fullName}
        errors={state.fieldErrors?.fullName}
      />

      <SelectField
        label="Fuso horário"
        name="timezone"
        value={timezone}
        onChange={(e) => setTimezone(e.target.value)}
        hint="Usado para datas, lembretes e o resumo do seu dia."
        errors={state.fieldErrors?.timezone}
      >
        <optgroup label="Brasil">
          {brazilTimezones.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="Outros países">
          {otherTimezones.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </option>
          ))}
        </optgroup>
      </SelectField>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Tema</legend>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-[var(--radius-control)] border px-2 py-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                theme === value
                  ? "border-accent bg-accent-soft text-ink"
                  : "border-line-strong bg-surface text-muted hover:text-ink",
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={theme === value}
                onChange={() => setTheme(value)}
                className="sr-only"
              />
              <Icon className="size-4" aria-hidden />
              {label}
            </label>
          ))}
        </div>
        {state.fieldErrors?.theme && <p className="mt-1.5 text-sm text-negative">{state.fieldErrors.theme[0]}</p>}
      </fieldset>

      <SubmitButton className="w-full sm:w-auto" pendingLabel="Salvando…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
