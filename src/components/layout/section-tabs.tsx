"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export type SectionTab = { href: string; label: string; exact?: boolean };

function TabsView({ tabs, pathname, label }: { tabs: SectionTab[]; pathname: string; label: string }) {
  return (
    <nav aria-label={label} className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((t) => {
          const active = t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(`${t.href}/`);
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

export function SectionTabs({ tabs, label }: { tabs: SectionTab[]; label: string }) {
  return <TabsView tabs={tabs} pathname={usePathname()} label={label} />;
}

export function SectionTabsFallback({ tabs, label }: { tabs: SectionTab[]; label: string }) {
  return <TabsView tabs={tabs} pathname="" label={label} />;
}
