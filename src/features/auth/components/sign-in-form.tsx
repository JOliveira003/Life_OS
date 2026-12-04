"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { SubmitButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { signIn } from "../actions";

const NOTICES: Record<string, { tone: "info" | "error"; text: string }> = {
  "link-invalido": {
    tone: "error",
    text: "Esse link expirou ou já foi usado. Entre com sua senha ou peça um novo link.",
  },
};

export function SignInForm() {
  const params = useSearchParams();
  const [state, action] = useActionState(signIn, idle);
  const notice = NOTICES[params.get("aviso") ?? ""];

  return (
    <form action={action} className="space-y-4" noValidate>
      {notice && state.status === "idle" && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}

      <input type="hidden" name="next" value={params.get("next") ?? ""} />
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
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.password}
      />
      <div className="flex justify-end">
        <Link href="/recuperar-senha" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
          Esqueci minha senha
        </Link>
      </div>
      <SubmitButton className="w-full" pendingLabel="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}
