import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarDays, CircleCheck, Target, Wallet } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { firstName, greetingFor, longDate } from "@/lib/domain/time";

export const metadata: Metadata = { title: "Início" };

const NOTICES: Record<string, string> = {
  "senha-alterada": "Senha alterada. Você já está conectado com a nova senha.",
};

export default function HomePage({ searchParams }: PageProps<"/inicio">) {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today searchParams={searchParams} />
    </Suspense>
  );
}

async function Today({ searchParams }: { searchParams: PageProps<"/inicio">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  if (!profile.onboarded_at) redirect("/onboarding");

  const now = new Date();
  const name = firstName(profile.full_name);
  const notice = NOTICES[typeof params.aviso === "string" ? params.aviso : ""];

  return (
    <div className="space-y-8">
      {notice && <Notice tone="success">{notice}</Notice>}

      <header>
        <p className="text-sm capitalize text-muted">{longDate(now, profile.timezone)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {greetingFor(now, profile.timezone)}
          {name ? `, ${name}` : ""}.
        </h1>
      </header>

      <section aria-labelledby="em-construcao" className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
        <h2 id="em-construcao" className="text-base font-semibold">
          Seu Life OS está sendo montado
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          Sua conta e seu perfil já estão funcionando. Cada módulo aparece aqui e no menu quando
          estiver pronto para uso — nada de telas de enfeite.
        </p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2">
          <Step Icon={CircleCheck} done title="Conta e perfil" text="Login seguro, fuso horário e tema." />
          <Step Icon={Wallet} done title="Finanças" text="Contas, categorias, lançamentos e saldos. Orçamento e gráficos chegam em seguida." />
          <Step Icon={CalendarDays} title="Agenda, tarefas e rotina" text="Calendário com recorrência, listas e hábitos do dia." />
          <Step Icon={Target} title="Metas" text="Objetivos com prazo, aportes e quanto falta." />
        </ol>
      </section>
    </div>
  );
}

function Step({
  Icon,
  title,
  text,
  done = false,
}: {
  Icon: typeof Wallet;
  title: string;
  text: string;
  done?: boolean;
}) {
  return (
    <li className="flex gap-3 rounded-[var(--radius-control)] border border-line p-4">
      <Icon className={done ? "mt-0.5 size-4 shrink-0 text-accent" : "mt-0.5 size-4 shrink-0 text-muted"} aria-hidden />
      <div>
        <p className="text-sm font-medium">
          {title}
          <span className={done ? "ml-2 text-xs font-normal text-accent" : "ml-2 text-xs font-normal text-muted"}>
            {done ? "pronto" : "em breve"}
          </span>
        </p>
        <p className="mt-0.5 text-sm text-muted">{text}</p>
      </div>
    </li>
  );
}

function TodaySkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Carregando">
      <div className="space-y-2">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-9 w-72" />
      </div>
      <Skeleton className="h-64 w-full rounded-[var(--radius-card)]" />
    </div>
  );
}
