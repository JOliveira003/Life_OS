"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { requestPasswordReset, resetPassword } from "../actions";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, idle);

  if (state.status === "success") {
    return <Notice tone="success">{state.message}</Notice>;
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField
        label="E-mail da conta"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <SubmitButton className="w-full" pendingLabel="Enviando…">
        Enviar link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPassword, idle);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={72}
        hint="Pelo menos 8 caracteres, com letras e números."
        errors={state.fieldErrors?.password}
      />
      <TextField
        label="Repita a nova senha"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirm}
      />
      <SubmitButton className="w-full" pendingLabel="Salvando…">
        Salvar nova senha
      </SubmitButton>
    </form>
  );
}
