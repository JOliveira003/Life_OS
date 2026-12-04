"use client";

import { startTransition, useOptimistic } from "react";
import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { MealStatus } from "@/lib/domain/body";
import { setMealStatus } from "../actions";

const OPTIONS: { value: MealStatus; label: string; Icon: typeof Check; on: string }[] = [
  { value: "followed", label: "Seguiu", Icon: Check, on: "border-accent bg-accent text-accent-ink" },
  { value: "partial", label: "Em parte", Icon: Minus, on: "border-warning bg-warning text-white" },
  { value: "skipped", label: "Pulou", Icon: X, on: "border-line-strong bg-surface-2 text-ink" },
];

function send(itemId: string, date: string, status: string) {
  const fd = new FormData();
  fd.set("itemId", itemId);
  fd.set("date", date);
  fd.set("status", status);
  return setMealStatus(fd);
}

/** Três botões: seguiu / em parte / pulou. Tocar no marcado limpa. */
export function MealStatusButtons({ itemId, date, status, label }: { itemId: string; date: string; status: MealStatus | null; label: string }) {
  const [value, setValue] = useOptimistic(status);
  return (
    <div role="group" aria-label={`Como foi: ${label}`} className="flex gap-1">
      {OPTIONS.map(({ value: v, label: l, Icon, on }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={active}
            title={l}
            onClick={() =>
              startTransition(async () => {
                setValue(active ? null : v);
                await send(itemId, date, active ? "clear" : v);
              })
            }
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors",
              active ? on : "border-line-strong text-muted hover:text-ink",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">{l}</span>
            <span className="sr-only sm:hidden">{l}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Versão compacta para o Início: um check que marca "seguiu". */
export function MealCheck({ itemId, date, done, label }: { itemId: string; date: string; done: boolean; label: string }) {
  const [value, setValue] = useOptimistic(done);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={value}
      aria-label={value ? `Desmarcar: ${label}` : `Marcar como seguida: ${label}`}
      onClick={() =>
        startTransition(async () => {
          setValue(!value);
          await send(itemId, date, value ? "clear" : "followed");
        })
      }
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
        value ? "border-accent bg-accent text-accent-ink" : "border-line-strong hover:border-accent",
      )}
    >
      <Check className={cn("size-3.5", value ? "opacity-100" : "opacity-0")} strokeWidth={3} aria-hidden />
    </button>
  );
}
