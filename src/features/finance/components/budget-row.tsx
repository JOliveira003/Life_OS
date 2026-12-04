"use client";

import { useActionState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";
import { idle } from "@/lib/forms";
import { budgetStatus } from "@/lib/domain/finance";
import { formatBRL } from "@/lib/domain/money";
import { setBudget } from "../actions";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-control)] border border-line-strong text-muted hover:border-accent hover:text-accent"
      aria-label="Salvar limite"
      title="Salvar limite"
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
    </button>
  );
}

export function BudgetRow({
  categoryId,
  name,
  color,
  month,
  spentCents,
  limitCents,
  limitInput,
}: {
  categoryId: string;
  name: string;
  color: string;
  month: string;
  spentCents: number;
  limitCents: number | null;
  limitInput: string;
}) {
  const [state, action] = useActionState(setBudget, idle);
  const status = limitCents ? budgetStatus(spentCents, limitCents) : null;
  const bar = status?.level === "over" ? "var(--negative)" : status?.level === "warning" ? "var(--warning)" : color;

  return (
    <li className="space-y-2 px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="tabular text-xs text-muted">
            {formatBRL(spentCents)} gasto
            {status && (
              <>
                {" · "}
                <span
                  className={cn(
                    status.level === "over" && "font-medium text-negative",
                    status.level === "warning" && "font-medium text-warning",
                  )}
                >
                  {status.level === "over"
                    ? `${formatBRL(-status.remainingCents)} acima do limite`
                    : `${formatBRL(status.remainingCents)} disponível`}
                </span>
              </>
            )}
          </p>
        </div>
        <form action={action} key={state.nonce ?? "f"} className="flex items-center gap-2" noValidate>
          <input type="hidden" name="categoryId" value={categoryId} />
          <input type="hidden" name="month" value={month} />
          <label className="flex h-10 w-36 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface focus-within:border-accent">
            <span className="pl-2.5 text-xs text-muted" aria-hidden>R$</span>
            <span className="sr-only">Limite para {name}</span>
            <input
              name="limit"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Sem limite"
              defaultValue={state.status === "error" ? state.values?.limit : limitInput}
              aria-invalid={Boolean(state.fieldErrors?.limit)}
              className="tabular h-full w-full bg-transparent px-1.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
            />
          </label>
          <SaveButton />
        </form>
      </div>
      {status && (
        <div
          className="h-1.5 rounded-full bg-surface-2"
          role="progressbar"
          aria-label={`${name}: ${status.percent}% do limite`}
          aria-valuenow={status.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-1.5 rounded-full" style={{ width: `${Math.min(status.percent, 100)}%`, backgroundColor: bar }} />
        </div>
      )}
      {state.status === "error" && (
        <p className="text-sm text-negative" role="alert">{state.fieldErrors?.limit?.[0] ?? state.message}</p>
      )}
      {state.status === "success" && <p className="text-xs text-accent" role="status">{state.message}</p>}
    </li>
  );
}
