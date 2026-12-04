"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, ListChecks, Settings, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";

// Só entram aqui módulos que já funcionam. Cada fase adiciona o seu.
export const NAV_ITEMS = [
  { href: "/inicio", label: "Início", Icon: House },
  { href: "/financas", label: "Finanças", Icon: Wallet },
  { href: "/tarefas", label: "Tarefas", Icon: ListChecks },
  { href: "/configuracoes", label: "Configurações", Icon: Settings },
] as const;

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  return <SidebarNavView isActive={useIsActive()} />;
}

/** Mesma navegação sem destaque: aparece na hora, antes de o endereço ser conhecido. */
export function SidebarNavFallback() {
  return <SidebarNavView isActive={() => false} />;
}

function SidebarNavView({ isActive }: { isActive: (href: string) => boolean }) {
  return (
    <nav aria-label="Principal" className="space-y-0.5">
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm transition-colors",
              active ? "bg-surface-2 font-medium text-ink" : "text-muted hover:bg-surface-2/60 hover:text-ink",
            )}
          >
            <Icon className={cn("size-4", active && "text-accent")} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  return <BottomNavView isActive={useIsActive()} />;
}

export function BottomNavFallback() {
  return <BottomNavView isActive={() => false} />;
}

function BottomNavView({ isActive }: { isActive: (href: string) => boolean }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="flex">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
                  active ? "font-medium text-ink" : "text-muted",
                )}
              >
                <Icon className={cn("size-5", active && "text-accent")} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
