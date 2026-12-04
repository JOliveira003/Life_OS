import { LogOut } from "lucide-react";
import { requireProfile, requireUser } from "@/features/auth/session";
import { signOut } from "@/features/auth/actions";
import { Skeleton } from "@/components/ui/skeleton";

function initials(name: string, email: string) {
  const source = name.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Bloco do usuário no rodapé do menu lateral (lê a sessão: fica em <Suspense>). */
export async function UserMenu() {
  const [user, profile] = await Promise.all([requireUser(), requireProfile()]);
  return (
    <div className="flex items-center gap-3 border-t border-line pt-4">
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted"
      >
        {initials(profile.full_name, user.email)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{profile.full_name || "Sem nome"}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
      <form action={signOut}>
        <button
          type="submit"
          className="grid size-8 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-2 hover:text-ink"
          aria-label="Sair da conta"
          title="Sair"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

export function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-3 border-t border-line pt-4">
      <Skeleton className="size-8 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}
