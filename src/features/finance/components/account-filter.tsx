"use client";

import { useRouter } from "next/navigation";

export function AccountFilter({
  accounts,
  value,
  month,
}: {
  accounts: { id: string; name: string }[];
  value: string;
  month: string;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Filtrar por conta</span>
      <select
        value={value}
        onChange={(e) => {
          const conta = e.target.value;
          router.push(`/financas/lancamentos?mes=${month}${conta ? `&conta=${conta}` : ""}`);
        }}
        className="h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
      >
        <option value="">Todas as contas</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  );
}
