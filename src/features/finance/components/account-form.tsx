"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { ColorField } from "@/components/ui/color-field";
import { SelectField, TextField } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { idle } from "@/lib/forms";
import { ACCOUNT_TYPES, PALETTE } from "../constants";
import { saveAccount } from "../actions";

export type AccountDefaults = {
  id?: string;
  name: string;
  type: string;
  /** Conta: saldo inicial. Cartão: quanto deve (positivo). */
  openingBalance: string;
  color: string;
  creditLimit: string;
  closingDay: string;
  dueDay: string;
};

export function AccountForm({ defaults }: { defaults: AccountDefaults }) {
  const [state, action] = useActionState(saveAccount, idle);
  const v = state.values ?? defaults;
  const [type, setType] = useState(v.type);
  const isCard = type === "credit_card";
  const f = state.fieldErrors;

  return (
    <form action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}

      <TextField
        label="Nome"
        name="name"
        defaultValue={v.name}
        maxLength={60}
        placeholder={isCard ? "Ex.: Nubank, Itaú Visa" : "Ex.: Nubank, Carteira, Itaú Poupança"}
        errors={f?.name}
        autoFocus={!defaults.id}
      />
      <SelectField label="Tipo" name="type" value={type} onChange={(e) => setType(e.target.value)} errors={f?.type}>
        {ACCOUNT_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>

      {isCard ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <MoneyField
              label="Dívida anterior (opcional)"
              name="openingBalance"
              defaultValue={v.openingBalance}
              errors={f?.openingBalance}
              hint="Deixe vazio e lance as compras e parcelas dentro do cartão: assim cada fatura fica certa. Use só para uma dívida que não quer detalhar."
            />
            <MoneyField label="Limite" name="creditLimit" defaultValue={v.creditLimit} errors={f?.creditLimit} hint="Opcional. Mostra quanto ainda pode usar." />
          </div>
          <div className="grid grid-cols-2 gap-5">
            <TextField label="Dia de fechamento" name="closingDay" type="number" min={1} max={31} inputMode="numeric" placeholder="Ex.: 3" defaultValue={v.closingDay} errors={f?.closingDay} />
            <TextField label="Dia de vencimento" name="dueDay" type="number" min={1} max={31} inputMode="numeric" placeholder="Ex.: 10" defaultValue={v.dueDay} errors={f?.dueDay} />
          </div>
          <p className="-mt-2 text-sm text-muted">
            Com os dois dias, o app separa a fatura fechada (a pagar) da fatura aberta e avisa perto do vencimento.
          </p>
        </>
      ) : (
        <MoneyField
          label="Saldo inicial"
          name="openingBalance"
          defaultValue={v.openingBalance}
          errors={f?.openingBalance}
          hint="Quanto havia na conta antes do primeiro lançamento. Conta no negativo (cheque especial): use sinal de menos, ex.: -350,00"
        />
      )}
      {!isCard && (
        <>
          <input type="hidden" name="creditLimit" value="" />
          <input type="hidden" name="closingDay" value="" />
          <input type="hidden" name="dueDay" value="" />
        </>
      )}
      <ColorField name="color" colors={PALETTE} defaultValue={v.color} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/financas/contas" className={buttonClass("ghost")}>
          Cancelar
        </Link>
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar alterações" : isCard ? "Adicionar cartão" : "Criar conta"}</SubmitButton>
      </div>
    </form>
  );
}
