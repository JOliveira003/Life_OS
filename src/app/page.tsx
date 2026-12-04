import Link from "next/link";
import { CalendarDays, Target, Wallet } from "lucide-react";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { DeletedAccountNotice } from "@/features/account/deleted-notice";
import { buttonClass } from "@/components/ui/button-styles";

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="/entrar" className={buttonClass("ghost")}>
          Entrar
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-16 sm:px-8">
        <Suspense fallback={null}>
          <DeletedAccountNotice />
        </Suspense>
        <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
          Organize seu presente. Controle seu dinheiro.{" "}
          <span className="text-accent">Construa seu futuro.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted">
          Agenda, tarefas, rotina, finanças e metas num só lugar — simples no primeiro dia,
          completo quando você precisar.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/criar-conta" className={buttonClass("primary", "h-12 px-6 text-base")}>
            Criar conta grátis
          </Link>
          <Link href="/entrar" className={buttonClass("secondary", "h-12 px-6 text-base")}>
            Já tenho conta
          </Link>
        </div>

        <ul className="mt-20 grid gap-6 border-t border-line pt-10 sm:grid-cols-3">
          <Pillar Icon={CalendarDays} title="Seu tempo" text="Calendário, tarefas e a rotina do dia na mesma linha do tempo." />
          <Pillar Icon={Wallet} title="Seu dinheiro" text="Contas, gastos por categoria e orçamento que se atualiza sozinho." />
          <Pillar Icon={Target} title="Seus objetivos" text="Metas com prazo e quanto guardar por mês para chegar lá." />
        </ul>
      </main>
      <footer className="flex flex-wrap gap-4 border-t border-line px-5 py-6 text-sm text-muted sm:px-8">
        <span>Life OS</span>
        <Link href="/privacidade" className="hover:text-ink">Privacidade</Link>
        <Link href="/termos" className="hover:text-ink">Termos de uso</Link>
      </footer>
    </div>
  );
}

function Pillar({ Icon, title, text }: { Icon: typeof Wallet; title: string; text: string }) {
  return (
    <li>
      <Icon className="size-5 text-accent" aria-hidden />
      <h2 className="mt-3 font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </li>
  );
}
