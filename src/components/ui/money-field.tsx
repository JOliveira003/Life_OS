import { useId } from "react";
import { cn } from "@/lib/cn";

/** Campo de valor em reais. Aceita "1.234,56", "89,90", "50". */
export function MoneyField({
  label,
  name,
  defaultValue,
  errors,
  hint,
  autoFocus,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  errors?: string[];
  hint?: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const id = useId();
  const invalid = Boolean(errors?.length);
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div
        className={cn(
          "flex h-11 items-center rounded-[var(--radius-control)] border bg-surface focus-within:border-accent sm:h-10",
          invalid ? "border-negative" : "border-line-strong",
        )}
      >
        <span className="pl-3 text-sm text-muted" aria-hidden>
          R$
        </span>
        <input
          id={id}
          name={name}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className="tabular h-full w-full bg-transparent px-2 text-base text-ink placeholder:text-muted/70 focus:outline-none sm:text-sm"
        />
      </div>
      {invalid ? (
        <p id={`${id}-error`} className="text-sm text-negative">{errors![0]}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
