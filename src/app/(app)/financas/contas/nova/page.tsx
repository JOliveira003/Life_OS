import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountForm } from "@/features/finance/components/account-form";
import { PALETTE } from "@/features/finance/constants";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Nova conta" };

export default function NewAccountPage({ searchParams }: PageProps<"/financas/contas/nova">) {
  return (
    <div className="max-w-xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <NewAccount searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewAccount({ searchParams }: { searchParams: PageProps<"/financas/contas/nova">["searchParams"] }) {
  const isCard = (await searchParams).tipo === "cartao";
  return (
    <>
      <h2 className="text-lg font-semibold">{isCard ? "Novo cartão de crédito" : "Nova conta"}</h2>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <AccountForm
          defaults={{
            name: "",
            type: isCard ? "credit_card" : "checking",
            openingBalance: "",
            color: isCard ? PALETTE[2] : PALETTE[0],
            creditLimit: "",
            closingDay: "",
            dueDay: "",
          }}
        />
      </div>
    </>
  );
}
