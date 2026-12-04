import type { Metadata } from "next";
import { RoutineForm } from "@/features/routine/components/routine-form";

export const metadata: Metadata = { title: "Nova atividade" };

export default function NewRoutineItemPage() {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Nova atividade</h1>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <RoutineForm defaults={{ title: "", time: "07:00", duration: "", weekdays: [1, 2, 3, 4, 5], active: true }} />
      </div>
    </div>
  );
}
