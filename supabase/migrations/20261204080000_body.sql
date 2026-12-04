-- Life OS — Corpo: medidas e plano alimentar

-- Medidas que a pessoa acompanha (peso, cintura… e as que criar).
create table public.body_metrics (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null check (char_length(trim(name)) between 1 and 40),
  unit         text not null check (char_length(trim(unit)) between 1 and 10),
  position     smallint not null default 0,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (id, user_id)
);
create index body_metrics_user_idx on public.body_metrics (user_id);
create unique index body_metrics_user_name_uq on public.body_metrics (user_id, lower(trim(name))) where archived_at is null;

-- Um valor por medida por dia.
create table public.body_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  metric_id    uuid not null,
  measured_on  date not null,
  value        numeric(7, 2) not null check (value > 0 and value < 100000),
  created_at   timestamptz not null default now(),
  foreign key (metric_id, user_id) references public.body_metrics (id, user_id) on delete cascade,
  unique (metric_id, measured_on)
);
create index body_entries_user_date_idx on public.body_entries (user_id, measured_on);
create index body_entries_metric_user_idx on public.body_entries (metric_id, user_id);

-- Refeições do plano alimentar.
create table public.meal_plan_items (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(trim(title)) between 1 and 60),
  time_of_day  time not null,
  description  text not null default '' check (char_length(description) <= 1000),
  weekdays     smallint[] not null default array[0,1,2,3,4,5,6]::smallint[]
               check (cardinality(weekdays) between 1 and 7 and weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);
create index meal_plan_items_user_idx on public.meal_plan_items (user_id);
create trigger meal_plan_items_set_updated_at before update on public.meal_plan_items
  for each row execute function public.set_updated_at();

-- Como foi cada refeição num dia.
create table public.meal_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id     uuid not null,
  log_date    date not null,
  status      text not null check (status in ('followed', 'partial', 'skipped')),
  note        text not null default '' check (char_length(note) <= 280),
  created_at  timestamptz not null default now(),
  foreign key (item_id, user_id) references public.meal_plan_items (id, user_id) on delete cascade,
  unique (item_id, log_date)
);
create index meal_logs_user_date_idx on public.meal_logs (user_id, log_date);
create index meal_logs_item_user_idx on public.meal_logs (item_id, user_id);

alter table public.body_metrics enable row level security;
alter table public.body_entries enable row level security;
alter table public.meal_plan_items enable row level security;
alter table public.meal_logs enable row level security;

create policy "medidas: dono" on public.body_metrics for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "registros de medidas: dono" on public.body_entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "plano alimentar: dono" on public.meal_plan_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "registro de refeições: dono" on public.meal_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.body_metrics, public.body_entries, public.meal_plan_items, public.meal_logs from anon;
revoke truncate, references, trigger on table public.body_metrics, public.body_entries, public.meal_plan_items, public.meal_logs from authenticated;
grant select, insert, update, delete on table public.body_metrics, public.body_entries, public.meal_plan_items, public.meal_logs to authenticated;
