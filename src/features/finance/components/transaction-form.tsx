"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-styles";
import { SelectField, TextField } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { idle } from "@/lib/forms";
import type { Account, Category, TransactionKind } from "@/types/database";
import { saveTransaction } from "../actions";

const KINDS: { value: TransactionKind; label: string; Icon: typeof ArrowUpRight }[] = [
  { value: "expense", label: "Despesa", Icon: ArrowUpRight },
  { value: "income", label: "Receita", Icon: ArrowDownLeft },
  { value: "transfer", label: "Transferência", Icon: ArrowLeftRight },
];

export type TransactionDefaults = {
  id?: string;
  kind: TransactionKind;
  amount: string;
  description: string;
  occurredOn: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  pending: boolean;
};

export function TransactionForm({
  defaults,
  accounts,
  categories,
  cancelHref,
}: {
  defaults: TransactionDefaults;
  accounts: Pick<Account, "id" | "name" | "archived_at">[];
  categories: Pick<Category, "id" | "name" | "kind" | "archived_at">[];
  cancelHref: string;
}) {
  const [state, action] = useActionState(saveTransaction, idle);
  const v = state.values;
  // Depois de "salvar e lançar outro", o formulário recomeça com o que voltou do servidor.
  const formKey = state.nonce ?? "form";
  const initialKind = (v?.kind as TransactionKind | undefined) ?? defaults.kind;
  const [kind, setKind] = useState<TransactionKind>(initialKind);

  const activeAccounts = accounts.filter((a) => !a.archived_at || a.id === defaults.accountId || a.id === defaults.toAccountId);
  const kindCategories = categories.filter(
    (c) => c.kind === kind && (!c.archived_at || c.id === defaults.categoryId),
  );

  const val = (name: keyof TransactionDefaults) =>
    v ? (v[name] ?? "") : String(defaults[name] === true ? "on" : defaults[name] === false ? "" : (defaults[name] ?? ""));

  return (
    <form key={formKey} action={action} className="space-y-5" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      {state.status === "success" && state.message && <Notice tone="success">{state.message}</Notice>}

      <fieldset>
        <legend className="sr-only">Tipo de lançamento</legend>
        <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] border border-line-strong bg-surface-2 p-1">
          {KINDS.map(({ value, label, Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-2 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                kind === value ? "bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--line)]" : "text-muted hover:text-ink",
              )}
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              <Icon className={cn("size-4", kind === value && value === "income" && "text-accent")} aria-hidden />
              <span className="truncate">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-[1fr_1.4fr]">
        <MoneyField label="Valor" name="amount" defaultValue={val("amount")} errors={state.fieldErrors?.amount} autoFocus={!defaults.id} />
        <TextField
          label="Descrição"
          name="description"
          defaultValue={val("description")}
          maxLength={140}
          placeholder={kind === "income" ? "Ex.: Salário" : kind === "transfer" ? "Ex.: Reserva do mês" : "Ex.: Supermercado"}
          errors={state.fieldErrors?.description}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Data" name="occurredOn" type="date" defaultValue={val("occurredOn")} errors={state.fieldErrors?.occurredOn} />
        <SelectField
          label={kind === "transfer" ? "De qual conta" : kind === "income" ? "Entrou em" : "Saiu de"}
          name="accountId"
          defaultValue={val("accountId")}
          errors={state.fieldErrors?.accountId}
        >
          {activeAccounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </SelectField>
      </div>

      {kind === "transfer" ? (
        <SelectField
          label="Para qual conta"
          name="toAccountId"
          defaultValue={val("toAccountId")}
          errors={state.fieldErrors?.toAccountId}
        >
          <option value="">Escolha…</option>
          {activeAccounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </SelectField>
      ) : (
        <SelectField
          label="Categoria"
          name="categoryId"
          defaultValue={val("categoryId")}
          errors={state.fieldErrors?.categoryId}
          hint={kindCategories.length === 0 ? "Nenhuma categoria desse tipo ainda. Crie em Finanças → Categorias." : undefined}
        >
          <option value="">Sem categoria</option>
          {kindCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>
      )}

      <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border border-line p-3">
        <input
          type="checkbox"
          name="pending"
          defaultChecked={val("pending") === "on"}
          className="mt-0.5 size-4 accent-[var(--accent)]"
        />
        <span className="text-sm">
          <span className="font-medium">
            {kind === "income" ? "Ainda não recebi" : kind === "transfer" ? "Ainda não transferi" : "Ainda não paguei"}
          </span>
          <span className="block text-muted">
            Fica como previsto: aparece nas contas a pagar/receber e não altera o saldo atual.
          </span>
        </span>
      </label>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Link href={cancelHref} className={buttonClass("ghost", "sm:mr-auto")}>
          Cancelar
        </Link>
        {!defaults.id && (
          <button type="submit" name="another" value="1" className={buttonClass("secondary")}>
            Salvar e lançar outro
          </button>
        )}
        <SubmitButton pendingLabel="Salvando…">{defaults.id ? "Salvar alterações" : "Salvar lançamento"}</SubmitButton>
      </div>
    </form>
  );
}
