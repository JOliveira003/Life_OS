"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { signUp } from "../actions";

export function SignUpForm() {
  const [state, action] = useActionState(signUp, idle);

  if (state.status === "success") {
    return <Notice tone="success">{state.message}</Notice>;
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField
        label="Seu nome"
        name="fullName"
        autoComplete="name"
        required
        maxLength={80}
        defaultValue={state.values?.fullName}
        errors={state.fieldErrors?.fullName}
      />
      <TextField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={72}
        hint="Pelo menos 8 caracteres, com letras e números."
        errors={state.fieldErrors?.password}
      />
      <SubmitButton className="w-full" pendingLabel="Criando conta…">
        Criar conta
      </SubmitButton>
      <p className="text-xs leading-relaxed text-muted">
        Ao criar a conta, você concorda com os{" "}
        <Link href="/termos" className="underline underline-offset-2">termos de uso</Link> e a{" "}
        <Link href="/privacidade" className="underline underline-offset-2">política de privacidade</Link>. Seus dados ficam só na sua conta, e você pode exportá-los ou excluir a conta quando quiser.
      </p>
    </form>
  );
}
