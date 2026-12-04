import type { Metadata } from "next";
import { MealForm } from "@/features/body/components/forms";

export const metadata: Metadata = { title: "Nova refeição" };

export default function NewMealPage() {
  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-lg font-semibold">Nova refeição do plano</h2>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <MealForm defaults={{ title: "", time: "12:00", description: "", weekdays: [0, 1, 2, 3, 4, 5, 6], active: true }} />
      </div>
    </div>
  );
}
