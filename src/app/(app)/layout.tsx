import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { BottomNav, BottomNavFallback, SidebarNav, SidebarNavFallback } from "@/components/layout/nav-links";
import { UserMenu, UserMenuSkeleton } from "@/components/layout/user-menu";

/**
 * Casca da área logada. A moldura (menu, logo) é estática e aparece na hora;
 * só o que depende do usuário espera a sessão, dentro de <Suspense>.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-3 py-5 md:flex">
        <Link href="/inicio" className="mb-8 px-3" aria-label="Life OS — Início">
          <Logo />
        </Link>
        <div className="flex-1">
          <Suspense fallback={<SidebarNavFallback />}>
            <SidebarNav />
          </Suspense>
        </div>
        <div className="px-1">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center border-b border-line bg-surface px-5 md:hidden">
          <Link href="/inicio" aria-label="Life OS — Início">
            <Logo />
          </Link>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-6 sm:px-8 md:pb-12 md:pt-10">
          {children}
        </main>
      </div>

      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
