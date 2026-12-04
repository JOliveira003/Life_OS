import type { Metadata } from "next";
import { AccountForm } from "@/features/finance/components/account-form";
import { PALETTE } from "@/features/finance/constants";

export const metadata: Metadata = { title: "Nova conta" };

export default function NewAccountPage() {
  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-lg font-semibold">Nova conta</h2>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <AccountForm defaults={{ name: "", type: "checking", openingBalance: "", color: PALETTE[0] }} />
      </div>
    </div>
  );
}
