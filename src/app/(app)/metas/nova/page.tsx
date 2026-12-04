import type { Metadata } from "next";
import { NewGoalForm } from "@/features/goals/components/goal-forms";

export const metadata: Metadata = { title: "Nova meta" };

export default function NewGoalPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Nova meta</h1>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <NewGoalForm />
      </div>
    </div>
  );
}
