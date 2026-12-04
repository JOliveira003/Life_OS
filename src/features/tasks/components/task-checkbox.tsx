"use client";

import { startTransition, useOptimistic } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { setTaskDone } from "../actions";

/** Marca/desmarca na hora; o servidor confirma em seguida. */
export function TaskCheckbox({ id, done, label, size = "md" }: { id: string; done: boolean; label: string; size?: "sm" | "md" }) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(done);

  function toggle() {
    const next = !optimisticDone;
    startTransition(async () => {
      setOptimisticDone(next);
      const fd = new FormData();
      fd.set("id", id);
      fd.set("done", next ? "1" : "0");
      await setTaskDone(fd);
    });
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={optimisticDone}
      aria-label={optimisticDone ? `Reabrir: ${label}` : `Concluir: ${label}`}
      onClick={toggle}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 transition-colors",
        size === "sm" ? "size-4" : "size-5",
        optimisticDone ? "border-accent bg-accent text-accent-ink" : "border-line-strong hover:border-accent",
      )}
    >
      <Check className={cn(size === "sm" ? "size-2.5" : "size-3", optimisticDone ? "opacity-100" : "opacity-0")} strokeWidth={3} aria-hidden />
    </button>
  );
}
