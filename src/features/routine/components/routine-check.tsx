"use client";

import { startTransition, useOptimistic } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { setRoutineDone } from "../actions";

export function RoutineCheck({ itemId, date, done, label }: { itemId: string; date: string; done: boolean; label: string }) {
  const [value, setValue] = useOptimistic(done);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={value}
      aria-label={value ? `Desmarcar: ${label}` : `Marcar como feito: ${label}`}
      onClick={() =>
        startTransition(async () => {
          setValue(!value);
          const fd = new FormData();
          fd.set("itemId", itemId);
          fd.set("date", date);
          fd.set("done", value ? "0" : "1");
          await setRoutineDone(fd);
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
