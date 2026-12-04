"use client";

import { useActionState } from "react";
import { CalendarX } from "lucide-react";
import { SubmitButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { idle, type FormState } from "@/lib/forms";

export function OccurrenceDelete({
  action,
  id,
  date,
  label,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  id: string;
  date: string;
  label: string;
}) {
  const [state, formAction] = useActionState(action, idle);
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="date" value={date} />
      {state.status === "error" && state.message && <Notice tone="error">{state.message}</Notice>}
      <SubmitButton variant="secondary" pendingLabel="Excluindo…">
        <CalendarX className="size-4" aria-hidden />
        {label}
      </SubmitButton>
    </form>
  );
}
