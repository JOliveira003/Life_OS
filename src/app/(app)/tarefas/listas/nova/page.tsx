import type { Metadata } from "next";
import { NewListForm } from "@/features/tasks/components/list-forms";

export const metadata: Metadata = { title: "Nova lista" };

export default function NewListPage() {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Nova lista</h1>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <NewListForm />
      </div>
    </div>
  );
}
