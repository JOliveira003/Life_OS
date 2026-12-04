"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/financas", label: "Visão geral", exact: true },
  { href: "/financas/lancamentos", label: "Lançamentos" },
  { href: "/financas/cartoes", label: "Cartões" },
  { href: "/financas/orcamento", label: "Orçamento" },
  { href: "/financas/contas", label: "Contas" },
  { href: "/financas/categorias", label: "Categorias" },
];

export function FinanceTabs() {
  return <FinanceTabsView pathname={usePathname()} />;
}

export function FinanceTabsFallback() {
  return <FinanceTabsView pathname="" />;
}

function FinanceTabsView({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Seções de finanças" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {TABS.map((t) => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px block border-b-2 px-3 py-2.5 text-sm transition-colors",
                  active ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink",
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
