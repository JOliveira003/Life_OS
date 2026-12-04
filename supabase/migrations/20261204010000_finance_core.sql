-- Life OS — Finanças: contas, categorias e lançamentos
-- Dinheiro sempre em centavos (bigint). Saldos nunca são gravados:
-- são calculados a partir dos lançamentos pela view account_balances.

-- ---------------------------------------------------------------------------
-- Contas (corrente, poupança, dinheiro, cartão, investimento)
-- ---------------------------------------------------------------------------
create table public.accounts (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name                   text not null check (char_length(trim(name)) between 1 and 60),
  type                   text not null check (type in ('checking', 'savings', 'cash', 'credit_card', 'investment')),
  opening_balance_cents  bigint not null default 0
                         check (opening_balance_cents between -100000000000 and 100000000000),
  color                  text not null default '#0F7B52' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  archived_at            timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  unique (id, user_id)
);

create index accounts_user_idx on public.accounts (user_id);
create unique index accounts_user_name_active_uq
  on public.accounts (user_id, lower(trim(name))) where archived_at is null;

create trigger accounts_set_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Categorias de receita e de despesa
-- ---------------------------------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind         text not null check (kind in ('income', 'expense')),
  name         text not null check (char_length(trim(name)) between 1 and 40),
  color        text not null default '#5F666D' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);

create index categories_user_idx on public.categories (user_id);
create unique index categories_user_kind_name_active_uq
  on public.categories (user_id, kind, lower(trim(name))) where archived_at is null;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Lançamentos
--   income   : entra em account_id
--   expense  : sai de account_id
--   transfer : sai de account_id e entra em to_account_id
--   status 'pending' = previsto / conta a pagar ou receber (não afeta o saldo atual)
-- ---------------------------------------------------------------------------
create table public.transactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text not null check (kind in ('income', 'expense', 'transfer')),
  amount_cents   bigint not null check (amount_cents > 0 and amount_cents <= 100000000000),
  occurred_on    date not null,
  account_id     uuid not null,
  to_account_id  uuid,
  category_id    uuid,
  status         text not null default 'paid' check (status in ('paid', 'pending')),
  description    text not null check (char_length(trim(description)) between 1 and 140),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Chaves compostas: impossível apontar para conta/categoria de outra pessoa.
  -- (NO ACTION: bloqueia apagar conta usada, mas deixa a exclusão do usuário cascatear.)
  foreign key (account_id, user_id)    references public.accounts (id, user_id),
  foreign key (to_account_id, user_id) references public.accounts (id, user_id),
  foreign key (category_id, user_id)   references public.categories (id, user_id),
  check ((kind = 'transfer') = (to_account_id is not null)),
  check (to_account_id is null or to_account_id <> account_id),
  check (kind <> 'transfer' or category_id is null)
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc, created_at desc);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_to_account_idx on public.transactions (to_account_id) where to_account_id is not null;
create index transactions_category_idx on public.transactions (category_id) where category_id is not null;

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- A categoria precisa ser do mesmo tipo do lançamento (despesa → categoria de despesa).
create or replace function public.transactions_check_category_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  category_kind text;
begin
  if new.category_id is not null then
    select c.kind into category_kind from public.categories c where c.id = new.category_id;
    if category_kind is distinct from new.kind then
      raise exception 'A categoria escolhida é de outro tipo de lançamento.'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger transactions_check_category_kind
  before insert or update of category_id, kind on public.transactions
  for each row execute function public.transactions_check_category_kind();

-- ---------------------------------------------------------------------------
-- RLS: o dono faz tudo com os próprios registros; ninguém vê os dos outros.
-- ---------------------------------------------------------------------------
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

create policy "contas: dono" on public.accounts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "categorias: dono" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "lançamentos: dono" on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.accounts, public.categories, public.transactions from anon;
revoke truncate, references, trigger on table public.accounts, public.categories, public.transactions from authenticated;
grant select, insert, update, delete on table public.accounts, public.categories, public.transactions to authenticated;

-- ---------------------------------------------------------------------------
-- Saldos por conta (respeita a RLS de quem consulta: security_invoker)
-- ---------------------------------------------------------------------------
create view public.account_balances
with (security_invoker = true)
as
with movements as (
  select t.account_id, t.status,
         case t.kind when 'income' then t.amount_cents else -t.amount_cents end as delta
  from public.transactions t
  union all
  select t.to_account_id, t.status, t.amount_cents
  from public.transactions t
  where t.kind = 'transfer'
)
select
  a.id as account_id,
  a.user_id,
  a.opening_balance_cents
    + coalesce(sum(m.delta) filter (where m.status = 'paid'), 0)::bigint as balance_cents,
  a.opening_balance_cents
    + coalesce(sum(m.delta), 0)::bigint as projected_balance_cents
from public.accounts a
left join movements m on m.account_id = a.id
group by a.id, a.user_id, a.opening_balance_cents;

revoke all on public.account_balances from anon;
grant select on public.account_balances to authenticated;
