-- Life OS — Orçamento mensal por categoria de despesa

create table public.budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id   uuid not null,
  month         date not null check (extract(day from month) = 1),
  limit_cents   bigint not null check (limit_cents > 0 and limit_cents <= 100000000000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete cascade,
  unique (user_id, category_id, month)
);

create index budgets_user_month_idx on public.budgets (user_id, month);
create index budgets_category_idx on public.budgets (category_id);

create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- Só categorias de despesa têm orçamento.
create or replace function public.budgets_check_category_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select c.kind from public.categories c where c.id = new.category_id) is distinct from 'expense' then
    raise exception 'Orçamento só vale para categorias de despesa.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger budgets_check_category_kind
  before insert or update of category_id on public.budgets
  for each row execute function public.budgets_check_category_kind();

alter table public.budgets enable row level security;

create policy "orçamentos: dono" on public.budgets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.budgets from anon;
revoke truncate, references, trigger on table public.budgets from authenticated;
grant select, insert, update, delete on table public.budgets to authenticated;
