"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { anticipateInstallments } from "../actions";

export function AnticipateForm({ cardId, group }: { cardId: string; group: string }) {
  const [state, action] = useActionState(anticipateInstallments, idle);
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      <input type="hidden" name="cardId" value={cardId} />
      <input type="hidden" name="group" value={group} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <MoneyField
        label="Valor da antecipação (com desconto)"
        name="amount"
        defaultValue={state.values?.amount}
        errors={state.fieldErrors?.amount}
        hint="Opcional. Deixe vazio para antecipar pelo valor cheio das parcelas."
      />
      <SubmitButton pendingLabel="Antecipando…">Antecipar parcelas</SubmitButton>
    </form>
  );
}
