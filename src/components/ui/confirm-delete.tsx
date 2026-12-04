"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { idle, type FormState } from "@/lib/forms";
import { buttonClass } from "./button-styles";
import { Notice } from "./notice";

function Inner({ label, confirming, onFirstClick }: { label: string; confirming: boolean; onFirstClick: () => void }) {
  const { pending } = useFormStatus();
  if (!confirming) {
    return (
      <button type="button" onClick={onFirstClick} className={buttonClass("ghost", "text-negative hover:text-negative")}>
        <Trash2 className="size-4" aria-hidden />
        {label}
      </button>
    );
  }
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass("secondary", "border-negative text-negative hover:bg-negative-soft")}
    >
      <Trash2 className="size-4" aria-hidden />
      {pending ? "Excluindo…" : "Confirmar exclusão"}
    </button>
  );
}

/** Exclusão em dois cliques, sem caixa de diálogo do navegador. */
export function ConfirmDelete({
  action,
  id,
  label = "Excluir",
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  label?: string;
}) {
  const [state, formAction] = useActionState(action, idle);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(t);
  }, [confirming]);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <Inner label={label} confirming={confirming} onFirstClick={() => setConfirming(true)} />
    </form>
  );
}
