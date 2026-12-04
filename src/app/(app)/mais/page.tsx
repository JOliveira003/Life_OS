import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, HeartPulse, LogOut, Repeat, Settings, Target } from "lucide-react";
import { signOut } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Mais" };

const LINKS = [
  { href: "/rotina", label: "Rotina", text: "Horários do dia e consistência", Icon: Repeat },
  { href: "/metas", label: "Metas", text: "Objetivos, aportes e prazos", Icon: Target },
  { href: "/corpo", label: "Corpo", text: "Peso, medidas e plano alimentar", Icon: HeartPulse },
  { href: "/configuracoes", label: "Configurações", text: "Perfil, tema, dados e conta", Icon: Settings },
];

export default function MorePage() {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Mais</h1>
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        {LINKS.map(({ href, label, text, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2/60">
              <Icon className="size-5 text-muted" aria-hidden />
              <span className="flex-1">
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-muted">{text}</span>
              </span>
              <ChevronRight className="size-4 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <form action={signOut}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3.5 text-left text-sm hover:bg-surface-2/60">
          <LogOut className="size-5 text-muted" aria-hidden />
          Sair da conta
        </button>
      </form>
    </div>
  );
}
