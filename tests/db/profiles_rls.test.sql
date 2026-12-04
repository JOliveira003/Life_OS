-- Testes de segurança da tabela profiles.
-- Cada bloco falha com exceção se a regra for violada.

-- Dois usuários se cadastram; o trigger cria os perfis.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name": "  Ana Souza  "}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{}');

do $$
begin
  assert (select count(*) from public.profiles) = 2, 'perfis não foram criados no cadastro';
  assert (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 'Ana Souza',
    'nome do cadastro não foi copiado (ou não foi aparado)';
  assert (select timezone from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 'America/Sao_Paulo',
    'fuso padrão incorreto';
end $$;

-- A partir daqui, agimos como a Ana logada.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
declare
  n int;
begin
  -- Só enxerga o próprio perfil.
  assert (select count(*) from public.profiles) = 1, 'Ana enxerga perfis de outras pessoas';

  -- Não consegue alterar o perfil do Bruno (a RLS filtra: 0 linhas).
  update public.profiles set full_name = 'invadido' where id = '22222222-2222-2222-2222-222222222222';
  get diagnostics n = row_count;
  assert n = 0, 'Ana alterou o perfil do Bruno';

  -- Consegue alterar o próprio.
  update public.profiles set full_name = 'Ana S.', theme = 'dark' where id = '11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count;
  assert n = 1, 'Ana não conseguiu alterar o próprio perfil';

  -- Não consegue inserir perfis.
  begin
    insert into public.profiles (id) values ('33333333-3333-3333-3333-333333333333');
    raise exception 'FALHOU: insert permitido';
  exception when insufficient_privilege then null;
  end;

  -- Não consegue apagar perfis.
  begin
    delete from public.profiles;
    raise exception 'FALHOU: delete permitido';
  exception when insufficient_privilege then null;
  end;

  -- Não consegue mudar o próprio id para "virar" outra pessoa.
  begin
    update public.profiles set id = '22222222-2222-2222-2222-222222222222' where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'FALHOU: troca de id permitida';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  when others then null;
  end;

  -- Valores inválidos são barrados pelo banco.
  begin
    update public.profiles set theme = 'rosa' where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'FALHOU: tema inválido aceito';
  exception when check_violation then null;
  end;
end $$;
commit;

-- Visitante sem login não lê nada.
begin;
set local role anon;
do $$
begin
  perform 1 from public.profiles;
  raise exception 'FALHOU: anon leu profiles';
exception when insufficient_privilege then null;
end $$;
commit;

-- Apagar a conta apaga o perfil.
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
do $$
begin
  assert not exists (select 1 from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
    'perfil sobreviveu à exclusão da conta';
end $$;

select 'profiles_rls: ok' as resultado;
