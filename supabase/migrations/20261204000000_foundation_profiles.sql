-- Life OS — fundação
-- Perfis de usuário, funções utilitárias e políticas de RLS.
-- Convenção do projeto: toda tabela de dados do usuário tem RLS ligada
-- e políticas que só permitem acesso ao dono (auth.uid()).

-- ---------------------------------------------------------------------------
-- Utilitário: mantém updated_at em dia em qualquer tabela que o use.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfis: um por usuário do Supabase Auth, criado automaticamente no cadastro.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default ''
                check (char_length(full_name) <= 80),
  timezone      text not null default 'America/Sao_Paulo'
                check (char_length(timezone) between 1 and 64),
  currency      text not null default 'BRL'
                check (currency ~ '^[A-Z]{3}$'),
  theme         text not null default 'system'
                check (theme in ('system', 'light', 'dark')),
  preferences   jsonb not null default '{}'::jsonb
                check (jsonb_typeof(preferences) = 'object'),
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.profiles is
  'Dados de perfil do usuário. Um registro por auth.users, criado pelo trigger on_auth_user_created.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- O dono não pode trocar o próprio id nem a data de criação.
create or replace function public.profiles_protect_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
    raise exception 'id e created_at não podem ser alterados';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.profiles_protect_columns();

-- ---------------------------------------------------------------------------
-- RLS: cada pessoa lê e altera apenas o próprio perfil.
-- Inserção é feita só pelo trigger de cadastro; exclusão acontece em cascata
-- quando a conta em auth.users é apagada.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "perfil: dono lê"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "perfil: dono atualiza"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke all on table public.profiles from anon;
revoke insert, delete, truncate on table public.profiles from authenticated;
grant select, update on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Cria o perfil quando alguém se cadastra. O nome vem dos metadados enviados
-- no formulário de cadastro (options.data.full_name).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 80)
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
