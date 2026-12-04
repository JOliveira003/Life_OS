-- Simula o mínimo do ambiente Supabase num Postgres comum, para rodar as
-- migrações e os testes de RLS sem Docker (scripts/test-db.sh).
-- NÃO é aplicado no Supabase de verdade.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;

create table auth.users (
  id                  uuid primary key default gen_random_uuid(),
  email               text unique,
  raw_user_meta_data  jsonb not null default '{}'::jsonb
);

-- No Supabase, auth.uid() lê o "sub" do JWT da requisição.
create function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- O Supabase concede tudo nas tabelas novas de public a esses papéis;
-- quem restringe é a RLS (e os revokes de cada migração).
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
