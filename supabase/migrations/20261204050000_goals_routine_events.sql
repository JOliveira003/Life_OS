-- Life OS — Metas, Rotina, Calendário e exclusão da própria conta

-- ===========================================================================
-- Metas
-- ===========================================================================
create table public.goals (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title               text not null check (char_length(trim(title)) between 1 and 100),
  category            text not null default 'personal'
                      check (category in ('financial', 'professional', 'personal', 'study', 'health', 'purchase', 'travel')),
  kind                text not null check (kind in ('amount', 'milestones')),
  target_cents        bigint check (target_cents > 0 and target_cents <= 100000000000),
  monthly_plan_cents  bigint check (monthly_plan_cents > 0 and monthly_plan_cents <= 100000000000),
  deadline            date,
  notes               text not null default '' check (char_length(notes) <= 2000),
  completed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (id, user_id),
  check (kind <> 'amount' or target_cents is not null),
  check (kind = 'amount' or (target_cents is null and monthly_plan_cents is null))
);
create index goals_user_idx on public.goals (user_id);
create trigger goals_set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- Aportes (positivos) e retiradas (negativos) de metas em valor.
create table public.goal_contributions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id         uuid not null,
  amount_cents    bigint not null check (amount_cents <> 0 and abs(amount_cents) <= 100000000000),
  contributed_on  date not null,
  note            text not null default '' check (char_length(note) <= 140),
  created_at      timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index goal_contributions_goal_user_idx on public.goal_contributions (goal_id, user_id);

-- Etapas de metas sem valor (estudos, saúde, projetos).
create table public.goal_milestones (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id       uuid not null,
  title         text not null check (char_length(trim(title)) between 1 and 140),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index goal_milestones_goal_user_idx on public.goal_milestones (goal_id, user_id);

-- O tipo da meta define o que ela aceita.
create or replace function public.goal_children_check_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  goal_kind text;
begin
  select g.kind into goal_kind from public.goals g where g.id = new.goal_id;
  if tg_table_name = 'goal_contributions' and goal_kind is distinct from 'amount' then
    raise exception 'Aportes só valem para metas em valor.' using errcode = 'check_violation';
  end if;
  if tg_table_name = 'goal_milestones' and goal_kind is distinct from 'milestones' then
    raise exception 'Etapas só valem para metas por etapas.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger goal_contributions_check_kind before insert or update of goal_id on public.goal_contributions
  for each row execute function public.goal_children_check_kind();
create trigger goal_milestones_check_kind before insert or update of goal_id on public.goal_milestones
  for each row execute function public.goal_children_check_kind();

-- O tipo de uma meta não muda depois de criada.
create or replace function public.goals_lock_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind is distinct from old.kind then
    raise exception 'O tipo da meta não pode ser alterado.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger goals_lock_kind before update of kind on public.goals
  for each row execute function public.goals_lock_kind();

-- ===========================================================================
-- Rotina
-- ===========================================================================
create table public.routine_items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (char_length(trim(title)) between 1 and 80),
  time_of_day   time not null,
  duration_min  smallint check (duration_min between 1 and 1440),
  weekdays      smallint[] not null
                check (cardinality(weekdays) between 1 and 7 and weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id)
);
create index routine_items_user_idx on public.routine_items (user_id);
create trigger routine_items_set_updated_at before update on public.routine_items
  for each row execute function public.set_updated_at();

-- Um registro = item feito naquele dia.
create table public.routine_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id       uuid not null,
  log_date      date not null,
  created_at    timestamptz not null default now(),
  foreign key (item_id, user_id) references public.routine_items (id, user_id) on delete cascade,
  unique (item_id, log_date)
);
create index routine_logs_user_date_idx on public.routine_logs (user_id, log_date);
create index routine_logs_item_user_idx on public.routine_logs (item_id, user_id);

-- ===========================================================================
-- Calendário
-- Horários em timestamptz; eventos de dia inteiro guardam meia-noite local.
-- Repetição: freq + interval (+ dias da semana no semanal), até "until",
-- com datas excluídas (exdates) para apagar uma ocorrência só.
-- ===========================================================================
create table public.events (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title            text not null check (char_length(trim(title)) between 1 and 120),
  description      text not null default '' check (char_length(description) <= 2000),
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  all_day          boolean not null default false,
  color            text not null default '#3A5BA0' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  reminder_minutes integer check (reminder_minutes between 0 and 10080),
  recur_freq       text check (recur_freq in ('daily', 'weekly', 'monthly', 'yearly')),
  recur_interval   smallint not null default 1 check (recur_interval between 1 and 99),
  recur_weekdays   smallint[] check (recur_weekdays is null or (cardinality(recur_weekdays) between 1 and 7
                   and recur_weekdays <@ array[0,1,2,3,4,5,6]::smallint[])),
  recur_until      date,
  exdates          date[] not null default '{}',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at >= starts_at),
  check (ends_at - starts_at <= interval '62 days'),
  check (recur_freq = 'weekly' or recur_weekdays is null)
);
create index events_user_start_idx on public.events (user_id, starts_at);
create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- RLS
-- ===========================================================================
alter table public.goals enable row level security;
alter table public.goal_contributions enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.routine_items enable row level security;
alter table public.routine_logs enable row level security;
alter table public.events enable row level security;

create policy "metas: dono" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "aportes: dono" on public.goal_contributions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "etapas: dono" on public.goal_milestones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "rotina: dono" on public.routine_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "registros da rotina: dono" on public.routine_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "eventos: dono" on public.events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.goals, public.goal_contributions, public.goal_milestones,
  public.routine_items, public.routine_logs, public.events from anon;
revoke truncate, references, trigger on table public.goals, public.goal_contributions, public.goal_milestones,
  public.routine_items, public.routine_logs, public.events from authenticated;
grant select, insert, update, delete on table public.goals, public.goal_contributions, public.goal_milestones,
  public.routine_items, public.routine_logs, public.events to authenticated;

-- ===========================================================================
-- Excluir a própria conta (LGPD). Apaga o usuário; tudo dele cai em cascata.
-- security definer porque auth.users não é acessível ao papel authenticated;
-- só age sobre auth.uid(), nunca sobre outro id.
-- ===========================================================================
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sessão inválida.' using errcode = 'insufficient_privilege';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
