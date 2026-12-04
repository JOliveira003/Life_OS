"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { idle } from "@/lib/forms";
import type { Category } from "@/types/database";
import { addCardPurchase } from "../actions";

export function CardPurchaseForm({
  cardId,
  today,
  categories,
}: {
  cardId: string;
  today: string;
  categories: Pick<Category, "id" | "name">[];
}) {
  const [state, action] = useActionState(addCardPurchase, idle);
  const v = state.values;
  const [installments, setInstallments] = useState(Number(v?.installments || 1));
  const [amountIs, setAmountIs] = useState<"total" | "each">((v?.amountIs as "total" | "each") || "total");
  const f = state.fieldErrors;

  return (
    <form id="lancar" key={state.nonce ?? "f"} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="cardId" value={cardId} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && <Notice tone="success">{state.message}</Notice>}

      <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
        <TextField label="O que foi" name="description" maxLength={120} placeholder="Ex.: Mercado, iFood, TV" defaultValue={state.status === "error" ? v?.description : ""} errors={f?.description} autoFocus={Boolean(state.nonce)} />
        <MoneyField
          label={installments > 1 && amountIs === "each" ? "Valor de cada parcela" : "Valor"}
          name="amount"
          defaultValue={state.status === "error" ? v?.amount : ""}
          errors={f?.amount}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Data da compra" name="date" type="date" defaultValue={v?.date || today} errors={f?.date} />
        <SelectField label="Parcelas" name="installments" value={String(installments)} onChange={(e) => setInstallments(Number(e.target.value))} errors={f?.installments}>
          <option value="1">À vista</option>
          {Array.from({ length: 23 }, (_, i) => i + 2).map((n) => (
            <option key={n} value={n}>{n}x</option>
          ))}
        </SelectField>
        <SelectField label="Categoria" name="categoryId" defaultValue={state.status === "error" ? v?.categoryId : ""}>
          <option value="">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </SelectField>
      </div>

      {installments > 1 && (
        <div className="grid gap-4 rounded-[var(--radius-control)] border border-line p-3 sm:grid-cols-2">
          <fieldset>
            <legend className="text-sm font-medium">O valor informado é</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-line-strong bg-surface-2 p-1 text-sm">
              {([["total", "Total da compra"], ["each", "De cada parcela"]] as const).map(([value, label]) => (
                <label key={value} className={cn("cursor-pointer rounded-[6px] py-1.5 text-center", amountIs === value ? "bg-surface font-medium shadow-[0_0_0_1px_var(--line)]" : "text-muted")}>
                  <input type="radio" name="amountIs" value={value} checked={amountIs === value} onChange={() => setAmountIs(value)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <TextField
            label="Parcela atual"
            name="firstNumber"
            type="number"
            min={1}
            max={installments}
            inputMode="numeric"
            defaultValue={state.status === "error" ? v?.firstNumber : "1"}
            errors={f?.firstNumber}
            hint={`Compra nova: 1. Compra que já estava rolando: a parcela que cai nesta fatura (ex.: 4 de ${installments}).`}
          />
        </div>
      )}
      {installments === 1 && <input type="hidden" name="firstNumber" value="1" />}

      <SubmitButton className="w-full sm:w-auto" pendingLabel="Lançando…">Lançar no cartão</SubmitButton>
    </form>
  );
}
