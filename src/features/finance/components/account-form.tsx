"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ColorField } from "@/components/ui/color-field";
import { SelectField, TextField } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { ACCOUNT_TYPES, PALETTE } from "../constants";
import { saveAccount } from "../actions";

export function AccountForm({
  defaults,
}: {
  defaults: { id?: string; name: string; type: string; openingBalance: string; color: string };
}) {
  const [state, action] = useActionState(saveAccount, idle);
  const v = state.values ?? defaults;
  return (
    <form action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}

      <TextField
        label="Nome"
        name="name"
        defaultValue={v.name}
        maxLength={60}
        placeholder="Ex.: Nubank, Carteira, Itaú Poupança"
        errors={state.fieldErrors?.name}
        autoFocus={!defaults.id}
      />
      <SelectField label="Tipo" name="type" defaultValue={v.type} errors={state.fieldErrors?.type}>
        {ACCOUNT_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <MoneyField
        label="Saldo inicial"
        name="openingBalance"
        defaultValue={v.openingBalance}
        errors={state.fieldErrors?.openingBalance}
        hint="Quanto havia na conta antes do primeiro lançamento. Para dívida (ex.: fatura em aberto), use sinal de menos: -350,00"
      />
      <ColorField name="color" colors={PALETTE} defaultValue={v.color} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/financas/contas" className={buttonClass("ghost")}>
          Cancelar
        </Link>
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar alterações" : "Criar conta"}</SubmitButton>
      </div>
    </form>
  );
}
