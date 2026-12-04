import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AlertTriangle, Bell, CalendarDays, Clock, ListChecks, Repeat, Target, Utensils, Wallet } from "lucide-react";
import { requireProfile } from "@/features/auth/session";
import { listAccounts, listBudgets, listTransactionsOfMonth } from "@/features/finance/queries";
import { listTasks } from "@/features/tasks/queries";
import { listRoutineItems, listRoutineLogs } from "@/features/routine/queries";
import { listEventsBetween } from "@/features/calendar/queries";
import { listGoals } from "@/features/goals/queries";
import { listMealLogs, listMealPlan } from "@/features/body/queries";
import { MealCheck } from "@/features/body/components/meal-status";
import { weekdayOf } from "@/lib/domain/zoned";
import { TaskCheckbox } from "@/features/tasks/components/task-checkbox";
import { RoutineCheck } from "@/features/routine/components/routine-check";
import { goalProgressText } from "@/features/goals/components/goal-card";
import { Balance } from "@/features/finance/components/amount";
import { cardSummaries } from "@/features/finance/cards";
import { payableNow } from "@/lib/domain/cards";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { buildCalendarDays } from "@/lib/domain/calendar";
import { budgetStatus, summarize } from "@/lib/domain/finance";
import { formatBRL } from "@/lib/domain/money";
import { currentMonth, dayHeading, todayIn } from "@/lib/domain/month";
import { consistency, scheduledOn } from "@/lib/domain/routine";
import { addDays, compareOpenTasks, isOverdue } from "@/lib/domain/tasks";
import { firstName, greetingFor, longDate } from "@/lib/domain/time";
import { zonedParts, zonedToUtc } from "@/lib/domain/zoned";

export const metadata: Metadata = { title: "Início" };

const NOTICES: Record<string, string> = {
  "senha-alterada": "Senha alterada. Você já está conectado com a nova senha.",
};

export default function HomePage({ searchParams }: PageProps<"/inicio">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home searchParams={searchParams} />
    </Suspense>
  );
}

type TimelineEntry = {
  key: string;
  time: string | null; // null = dia inteiro / sem hora
  title: string;
  sub: string;
  kind: "event" | "routine" | "task" | "meal";
  color?: string;
  href: string;
  check?: React.ReactNode;
  done?: boolean;
  late?: boolean;
};

async function Home({ searchParams }: { searchParams: PageProps<"/inicio">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  if (!profile.onboarded_at) redirect("/onboarding");
  const tz = profile.timezone;
  const now = new Date();
  const today = todayIn(tz);
  const month = currentMonth(tz);
  const weekAhead = addDays(today, 8);

  const [accounts, monthTx, budgets, tasks, routineItems, routineLogs, events, goals, mealPlan, mealLogs] = await Promise.all([
    listAccounts(),
    listTransactionsOfMonth(month),
    listBudgets(month),
    listTasks(),
    listRoutineItems(),
    listRoutineLogs(addDays(today, -6), today),
    listEventsBetween(zonedToUtc(addDays(today, -1), "00:00", tz), zonedToUtc(weekAhead, "00:00", tz)),
    listGoals(),
    listMealPlan(),
    listMealLogs(today, today),
  ]);

  // ---- Finanças
  const activeAccounts = accounts.filter((a) => !a.archived_at && a.type !== "credit_card");
  const total = activeAccounts.reduce((s, a) => s + a.balance_cents, 0);
  const cards = await cardSummaries(accounts, today);
  const cardsToPay = cards.reduce((s, c) => s + (payableNow(c.summary)?.amountCents ?? 0), 0);
  const fin = summarize(monthTx);
  const spentBy = new Map(fin.byCategory.map((c) => [c.categoryId, c.expenseCents]));
  const budgetAlerts = budgets.filter((b) => budgetStatus(spentBy.get(b.category_id) ?? 0, b.limit_cents).level !== "ok");
  const billsSoon = monthTx.filter((t) => t.kind === "expense" && t.status === "pending" && t.occurred_on <= addDays(today, 3));

  // ---- Tarefas
  const openTasks = tasks.filter((t) => !t.parent_id && !t.completed_at);
  const overdueTasks = openTasks.filter((t) => isOverdue(t, today));
  const todayTasks = tasks.filter((t) => !t.parent_id && t.due_date !== null && (t.due_date === today || (!t.completed_at && t.due_date < today))).sort(compareOpenTasks);

  // ---- Rotina
  const doneKeys = new Set(routineLogs.map((l) => `${l.item_id}:${l.log_date}`));
  const activeRoutine = routineItems
    .filter((i) => i.active)
    .map((i) => ({ ...i, createdDate: zonedParts(new Date(i.created_at), tz).date }));
  const routineToday = activeRoutine.filter((i) => scheduledOn(i, today));
  const routineDone = routineToday.filter((i) => doneKeys.has(`${i.id}:${today}`)).length;
  const routineWeek = consistency(activeRoutine, doneKeys, today, 7);

  // ---- Agenda
  const calDays = buildCalendarDays(events, [], today, weekAhead, tz);
  const eventsToday = (calDays.get(today) ?? []).filter((i) => i.kind === "event");
  const upcoming = [...calDays.entries()]
    .filter(([d]) => d > today)
    .flatMap(([, items]) => items.filter((i) => i.kind === "event" && i.day === i.firstDay))
    .slice(0, 5);
  const reminders = [...eventsToday, ...(calDays.get(addDays(today, 1)) ?? [])].filter(
    (i) => i.start && i.reminderMinutes !== null && now.getTime() >= i.start.getTime() - i.reminderMinutes * 60_000 && now < i.start,
  );

  // ---- Metas
  const openGoals = goals.filter((g) => !g.completed_at).slice(0, 3);
  const goalsBehind = goals.filter((g) => !g.completed_at && goalProgressText(g, today).warn);

  // ---- Linha do dia: compromissos, rotina e tarefas de hoje, por horário.
  const timeline: TimelineEntry[] = [
    ...eventsToday.map((e) => ({
      key: e.key,
      time: e.startTime,
      title: e.title,
      sub: e.allDay ? "Dia inteiro" : `${e.startTime}–${e.endTime}`,
      kind: "event" as const,
      color: e.color,
      href: e.href,
    })),
    ...routineToday.map((i) => {
      const done = doneKeys.has(`${i.id}:${today}`);
      return {
        key: `r:${i.id}`,
        time: i.time_of_day.slice(0, 5),
        title: i.title,
        sub: `Rotina${i.duration_min ? ` · ${i.duration_min} min` : ""}`,
        kind: "routine" as const,
        href: "/rotina",
        done,
        check: <RoutineCheck itemId={i.id} date={today} done={done} label={i.title} />,
      };
    }),
    ...mealPlan
      .filter((m) => m.active && m.weekdays.includes(weekdayOf(today)))
      .map((m) => {
        const st = mealLogs.find((l) => l.item_id === m.id)?.status;
        return {
          key: `m:${m.id}`,
          time: m.time_of_day.slice(0, 5),
          title: m.title,
          sub: st === "partial" ? "Refeição · seguiu em parte" : st === "skipped" ? "Refeição · pulou" : "Refeição do plano",
          kind: "meal" as const,
          href: "/corpo/plano",
          done: st === "followed",
          check: <MealCheck itemId={m.id} date={today} done={st === "followed"} label={m.title} />,
        };
      }),
    ...todayTasks.map((t) => ({
      key: `t:${t.id}`,
      time: null,
      title: t.title,
      sub: t.due_date! < today ? "Tarefa atrasada" : "Tarefa para hoje",
      kind: "task" as const,
      href: `/tarefas/${t.id}`,
      done: Boolean(t.completed_at),
      late: !t.completed_at && t.due_date! < today,
      check: <TaskCheckbox id={t.id} done={Boolean(t.completed_at)} label={t.title} />,
    })),
  ].sort((a, b) => (a.time === b.time ? 0 : a.time === null ? -1 : b.time === null ? 1 : a.time.localeCompare(b.time)));
  const nowTime = zonedParts(now, tz).time;

  // ---- Avisos (regras simples, sem IA)
  const alerts: { tone: "warning" | "danger" | "info"; text: string; href: string }[] = [];
  for (const r of reminders) alerts.push({ tone: "info", text: `Lembrete: ${r.title} às ${r.startTime}`, href: r.href });
  if (overdueTasks.length) alerts.push({ tone: "danger", text: `${overdueTasks.length} ${overdueTasks.length === 1 ? "tarefa atrasada" : "tarefas atrasadas"}`, href: "/tarefas?ver=hoje" });
  for (const c of cards) {
    const pay = payableNow(c.summary);
    if (!pay || pay.amountCents <= 0) continue;
    const when = `${pay.dueDate.slice(8)}/${pay.dueDate.slice(5, 7)}`;
    if (pay.overdue) alerts.push({ tone: "danger", text: `Fatura do ${c.name} venceu em ${when} · ${formatBRL(pay.amountCents)}`, href: `/financas/cartoes/${c.id}` });
    else if (pay.dueDate <= addDays(today, 5)) alerts.push({ tone: "warning", text: `Fatura do ${c.name} vence ${pay.dueDate === today ? "hoje" : `em ${when}`} · ${formatBRL(pay.amountCents)}`, href: `/financas/cartoes/${c.id}` });
  }
  if (billsSoon.length) alerts.push({ tone: "warning", text: `${billsSoon.length} ${billsSoon.length === 1 ? "conta a pagar" : "contas a pagar"} até ${dayHeading(addDays(today, 3)).split(", ")[1]} · ${formatBRL(billsSoon.reduce((s, t) => s + t.amount_cents, 0))}`, href: `/financas/lancamentos?mes=${month}` });
  if (budgetAlerts.length) alerts.push({ tone: "warning", text: `${budgetAlerts.length} ${budgetAlerts.length === 1 ? "categoria perto ou acima" : "categorias perto ou acima"} do orçamento`, href: "/financas/orcamento" });
  for (const g of goalsBehind) alerts.push({ tone: "warning", text: `Meta “${g.title}”: ${goalProgressText(g, today).hint?.toLowerCase()}`, href: `/metas/${g.id}` });
  if (routineWeek.percent !== null && routineWeek.expected >= 5 && routineWeek.percent < 50) alerts.push({ tone: "info", text: `Sua rotina ficou em ${routineWeek.percent}% nos últimos 7 dias. Que tal começar pelo próximo item de hoje?`, href: "/rotina" });

  const name = firstName(profile.full_name);
  const notice = NOTICES[typeof params.aviso === "string" ? params.aviso : ""];

  return (
    <div className="space-y-8">
      {notice && <Notice tone="success">{notice}</Notice>}
      <header>
        <p className="text-sm capitalize text-muted">{longDate(now, tz)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {greetingFor(now, tz)}
          {name ? `, ${name}` : ""}.
        </h1>
      </header>

      <section aria-label="Resumo" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat href="/financas" Icon={Wallet} label="Saldo nas contas" value={activeAccounts.length ? <Balance cents={total} /> : "—"} note={cardsToPay > 0 ? `Faturas a pagar: ${formatBRL(cardsToPay)}` : activeAccounts.length ? `Mês: +${formatBRL(fin.incomeCents)} / −${formatBRL(fin.expenseCents)}` : "Cadastre uma conta"} warn={false} />
        <Stat href="/tarefas?ver=hoje" Icon={ListChecks} label="Tarefas abertas" value={String(openTasks.length)} note={overdueTasks.length ? `${overdueTasks.length} atrasada(s)` : "Nenhuma atrasada"} warn={overdueTasks.length > 0} />
        <Stat href="/rotina" Icon={Repeat} label="Rotina de hoje" value={routineToday.length ? `${routineDone}/${routineToday.length}` : "—"} note={routineWeek.percent !== null ? `${routineWeek.percent}% nos últimos 7 dias` : "Monte sua rotina"} />
        <Stat href="/agenda" Icon={CalendarDays} label="Compromissos hoje" value={String(eventsToday.length)} note={upcoming.length ? `${upcoming.length} nos próximos dias` : "Nada nos próximos dias"} />
      </section>

      {alerts.length > 0 && (
        <section aria-labelledby="avisos" className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
          <h2 id="avisos" className="flex items-center gap-2 text-sm font-semibold">
            <Bell className="size-4 text-muted" aria-hidden />
            Avisos
          </h2>
          <ul className="mt-2 space-y-1.5">
            {alerts.map((a, i) => (
              <li key={i}>
                <Link href={a.href} className={cn("flex items-start gap-2 text-sm hover:underline hover:underline-offset-4", a.tone === "danger" ? "text-negative" : a.tone === "warning" ? "text-warning" : "text-ink")}>
                  <AlertTriangle className={cn("mt-0.5 size-3.5 shrink-0", a.tone === "info" && "hidden")} aria-hidden />
                  {a.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="linha" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="linha" className="text-base font-semibold">Seu dia</h2>
            <Link href={`/agenda?visao=dia&data=${today}`} className="text-sm text-muted hover:text-ink">Abrir agenda</Link>
          </div>
          {timeline.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-4 py-6 text-sm text-muted">
              Nada para hoje ainda. Adicione um{" "}
              <Link href={`/agenda/novo?data=${today}`} className="text-ink underline underline-offset-4">compromisso</Link>, uma{" "}
              <Link href="/tarefas?ver=hoje" className="text-ink underline underline-offset-4">tarefa</Link> ou monte sua{" "}
              <Link href="/rotina" className="text-ink underline underline-offset-4">rotina</Link>.
            </div>
          ) : (
            <ol className="relative space-y-1 border-l-2 border-line pl-5">
              {timeline.map((e, idx) => {
                const isNowMarker = e.time !== null && e.time > nowTime && (idx === 0 || (timeline[idx - 1]!.time ?? "") <= nowTime);
                return (
                  <li key={e.key} className="relative">
                    {isNowMarker && (
                      <div className="relative -ml-5 mb-1 flex items-center gap-2 py-1 text-xs font-medium text-accent">
                        <span className="-ml-[7px] size-3 rounded-full border-2 border-bg bg-accent" aria-hidden />
                        Agora · {nowTime}
                      </div>
                    )}
                    <div className={cn("flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2.5", e.done && "opacity-60")}>
                      <span className="tabular w-11 shrink-0 text-sm text-muted">{e.time ?? "—"}</span>
                      {e.kind === "event" ? (
                        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.color }} aria-hidden />
                      ) : e.kind === "routine" ? (
                        <Clock className="size-3.5 shrink-0 text-muted" aria-hidden />
                      ) : e.kind === "meal" ? (
                        <Utensils className="size-3.5 shrink-0 text-muted" aria-hidden />
                      ) : (
                        <ListChecks className="size-3.5 shrink-0 text-muted" aria-hidden />
                      )}
                      <Link href={e.href} className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", e.done && "line-through")}>{e.title}</span>
                        <span className={cn("block text-xs", e.late ? "text-negative" : "text-muted")}>{e.sub}</span>
                      </Link>
                      {e.check}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="space-y-8">
          <section aria-labelledby="proximos" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="proximos" className="text-base font-semibold">Próximos compromissos</h2>
              <Link href="/agenda?visao=lista" className="text-sm text-muted hover:text-ink">Ver lista</Link>
            </div>
            {upcoming.length ? (
              <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
                {upcoming.map((u) => (
                  <li key={u.key}>
                    <Link href={u.href} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2/60">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: u.color }} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{u.title}</span>
                        <span className="block text-xs capitalize text-muted">{dayHeading(u.day)}{u.startTime ? ` · ${u.startTime}` : ""}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nada nos próximos 7 dias.</p>
            )}
          </section>

          <section aria-labelledby="metas" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="metas" className="text-base font-semibold">Metas em andamento</h2>
              <Link href="/metas" className="text-sm text-muted hover:text-ink">Ver metas</Link>
            </div>
            {openGoals.length ? (
              <ul className="space-y-3">
                {openGoals.map((g) => {
                  const t = goalProgressText(g, today);
                  return (
                    <li key={g.id}>
                      <Link href={`/metas/${g.id}`} className="block space-y-1.5">
                        <span className="flex justify-between gap-3 text-sm">
                          <span className="truncate">{g.title}</span>
                          <span className="tabular text-muted">{t.percent}%</span>
                        </span>
                        <span className="block h-1.5 rounded-full bg-surface-2">
                          <span className="block h-1.5 rounded-full bg-accent" style={{ width: `${Math.max(t.percent, 2)}%` }} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                <Target className="mr-1 inline size-3.5" aria-hidden />
                <Link href="/metas/nova" className="text-ink underline underline-offset-4">Crie uma meta</Link> para acompanhar aqui.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Stat({
  href,
  Icon,
  label,
  value,
  note,
  warn = false,
}: {
  href: string;
  Icon: typeof Wallet;
  label: string;
  value: React.ReactNode;
  note: string;
  warn?: boolean;
}) {
  return (
    <Link href={href} className="rounded-[var(--radius-card)] border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </p>
      <p className="tabular mt-1.5 truncate text-xl font-semibold">{value}</p>
      <p className={cn("mt-0.5 truncate text-xs", warn ? "text-negative" : "text-muted")}>{note}</p>
    </Link>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Carregando">
      <div className="space-y-2">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-9 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-[var(--radius-card)]" />)}
      </div>
      <Skeleton className="h-64 w-full rounded-[var(--radius-card)]" />
    </div>
  );
}
