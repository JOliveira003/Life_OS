import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, CircleCheck, ListChecks, Target, Wallet } from "lucide-react";
import { listTasks } from "@/features/tasks/queries";
import { TaskItem } from "@/features/tasks/components/task-item";
import { compareOpenTasks } from "@/lib/domain/tasks";
import { todayIn } from "@/lib/domain/month";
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
  const [profile, params, tasks] = await Promise.all([requireProfile(), searchParams, listTasks()]);
  if (!profile.onboarded_at) redirect("/onboarding");
  const today = todayIn(profile.timezone);
  const dueToday = tasks
    .filter((t) => !t.parent_id && !t.completed_at && t.due_date !== null && t.due_date <= today)
    .sort(compareOpenTasks);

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

      <section aria-labelledby="hoje" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="hoje" className="text-base font-semibold">Para hoje</h2>
          <Link href="/tarefas?ver=hoje" className="text-sm text-muted hover:text-ink">Ver tarefas</Link>
        </div>
        {dueToday.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            {dueToday.slice(0, 6).map((t) => (
              <TaskItem key={t.id} task={t} today={today} />
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-5 text-sm text-muted">
            Nenhuma tarefa com prazo para hoje.{" "}
            <Link href="/tarefas?ver=hoje" className="text-ink underline underline-offset-4">Adicionar</Link>
          </p>
        )}
        {dueToday.length > 6 && <p className="text-sm text-muted">e mais {dueToday.length - 6} em Tarefas.</p>}
      </section>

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
          <Step Icon={Wallet} done title="Finanças" text="Contas, lançamentos, saldos, orçamento e gráfico do mês." />
          <Step Icon={ListChecks} done title="Tarefas" text="Listas, prioridades, prazos, subtarefas e atrasadas." />
          <Step Icon={CalendarDays} title="Agenda e rotina" text="Calendário com recorrência e a rotina do dia." />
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
