-- Testes do orçamento: isolamento e regras.

insert into auth.users (id, email) values
  ('cccccccc-0000-0000-0000-000000000001', 'eva@example.com'),
  ('dddddddd-0000-0000-0000-000000000002', 'fabio@example.com');
insert into public.categories (id, user_id, kind, name) values
  ('dddddddd-2222-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000002', 'expense', 'Mercado do Fábio');
insert into public.budgets (user_id, category_id, month, limit_cents) values
  ('dddddddd-0000-0000-0000-000000000002', 'dddddddd-2222-0000-0000-000000000001', '2026-12-01', 50000);

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'cccccccc-0000-0000-0000-000000000001', true);
do $$
declare mercado uuid; salario uuid; n int;
begin
  insert into public.categories (kind, name) values ('expense', 'Mercado') returning id into mercado;
  insert into public.categories (kind, name) values ('income', 'Salário') returning id into salario;

  insert into public.budgets (category_id, month, limit_cents) values (mercado, '2026-12-01', 80000);
  assert (select count(*) from public.budgets) = 1, 'Eva vê orçamentos de outra pessoa';

  -- Upsert do mesmo mês atualiza em vez de duplicar.
  insert into public.budgets (category_id, month, limit_cents) values (mercado, '2026-12-01', 90000)
    on conflict (user_id, category_id, month) do update set limit_cents = excluded.limit_cents;
  assert (select limit_cents from public.budgets where category_id = mercado) = 90000, 'upsert não atualizou';

  begin
    insert into public.budgets (category_id, month, limit_cents) values (salario, '2026-12-01', 100);
    raise exception 'FALHOU: orçamento em categoria de receita';
  exception when check_violation then null;
  end;
  begin
    insert into public.budgets (category_id, month, limit_cents) values (mercado, '2026-12-15', 100);
    raise exception 'FALHOU: mês que não começa no dia 1';
  exception when check_violation then null;
  end;
  begin
    insert into public.budgets (category_id, month, limit_cents) values ('dddddddd-2222-0000-0000-000000000001', '2026-11-01', 100);
    raise exception 'FALHOU: orçamento em categoria alheia';
  exception when foreign_key_violation or check_violation then null;
  end;

  update public.budgets set limit_cents = 1 where user_id = 'dddddddd-0000-0000-0000-000000000002';
  get diagnostics n = row_count; assert n = 0, 'Eva alterou orçamento do Fábio';

  -- Excluir a categoria leva o orçamento junto.
  delete from public.categories where id = mercado;
  assert (select count(*) from public.budgets) = 0, 'orçamento ficou órfão';
end $$;
commit;

select 'budgets_rls: ok' as resultado;
