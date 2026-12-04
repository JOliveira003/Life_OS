import { Suspense } from "react";
import { FinanceTabs, FinanceTabsFallback } from "@/features/finance/components/finance-tabs";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Finanças</h1>
      <Suspense fallback={<FinanceTabsFallback />}>
        <FinanceTabs />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}
