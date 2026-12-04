"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { deleteMyAccount } from "./actions";

export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(deleteMyAccount, idle);
  if (!open) {
    return (
      <Button variant="ghost" className="text-negative hover:text-negative" onClick={() => setOpen(true)}>
        <Trash2 className="size-4" aria-hidden />
        Excluir minha conta
      </Button>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-[var(--radius-card)] border border-negative/40 bg-negative-soft p-4" noValidate>
      <p className="text-sm">
        <strong className="font-semibold">Isso apaga sua conta e todos os seus dados</strong> (finanças, tarefas, agenda, rotina e metas), sem como desfazer. Se quiser guardar uma cópia, exporte seus dados antes.
      </p>
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <TextField label="Para confirmar, digite EXCLUIR" name="confirm" autoComplete="off" errors={state.fieldErrors?.confirm} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pendingLabel="Excluindo…" className="bg-negative text-white">Excluir conta definitivamente</SubmitButton>
        <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
      </div>
    </form>
  );
}
