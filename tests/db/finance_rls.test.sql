-- Testes de finanças: isolamento entre usuários, regras de integridade e saldos.

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'carla@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'diego@example.com');

-- Diego (outro usuário) tem uma conta e uma categoria.
insert into public.accounts (id, user_id, name, type) values
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'Conta do Diego', 'checking');
insert into public.categories (id, user_id, kind, name) values
  ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'expense', 'Mercado');

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);

do $$
declare
  corrente uuid; carteira uuid; salario uuid; mercado uuid; n int;
  bal bigint; proj bigint;
begin
  -- Carla cria contas e categorias; user_id é preenchido sozinho.
  insert into public.accounts (name, type, opening_balance_cents) values ('Corrente', 'checking', 100000) returning id into corrente;
  insert into public.accounts (name, type) values ('Carteira', 'cash') returning id into carteira;
  insert into public.categories (kind, name) values ('income', 'Salário') returning id into salario;
  insert into public.categories (kind, name) values ('expense', 'Mercado') returning id into mercado;

  assert (select count(*) from public.accounts) = 2, 'Carla enxerga contas de outras pessoas';
  assert (select count(*) from public.categories) = 2, 'Carla enxerga categorias de outras pessoas';

  -- Lançamentos: +5000,00 salário, −250,00 mercado, 300,00 transferência, −80,00 pendente.
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, description)
    values ('income', 500000, '2026-12-05', corrente, salario, 'Salário');
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, description)
    values ('expense', 25000, '2026-12-06', corrente, mercado, 'Compras');
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, to_account_id, description)
    values ('transfer', 30000, '2026-12-07', corrente, carteira, 'Saque');
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, status, description)
    values ('expense', 8000, '2026-12-20', corrente, mercado, 'pending', 'Feira prevista');

  select balance_cents, projected_balance_cents into bal, proj from public.account_balances where account_id = corrente;
  assert bal = 100000 + 500000 - 25000 - 30000, format('saldo da corrente errado: %s', bal);
  assert proj = bal - 8000, format('saldo previsto errado: %s', proj);
  select balance_cents into bal from public.account_balances where account_id = carteira;
  assert bal = 30000, format('transferência não chegou na carteira: %s', bal);
  assert (select count(*) from public.account_balances) = 2, 'view de saldos mostra contas alheias';

  -- Não pode lançar na conta do Diego, nem usar a categoria dele.
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, description)
      values ('expense', 100, '2026-12-01', 'bbbbbbbb-1111-0000-0000-000000000001', 'invasão');
    raise exception 'FALHOU: lançamento em conta alheia';
  exception when foreign_key_violation or insufficient_privilege then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, description)
      values ('expense', 100, '2026-12-01', corrente, 'bbbbbbbb-2222-0000-0000-000000000001', 'invasão');
    raise exception 'FALHOU: categoria alheia aceita';
  exception when foreign_key_violation or check_violation then null;
  end;

  -- Não pode criar registro em nome do Diego.
  begin
    insert into public.accounts (user_id, name, type) values ('bbbbbbbb-0000-0000-0000-000000000002', 'falsa', 'cash');
    raise exception 'FALHOU: conta criada em nome de outro';
  exception when insufficient_privilege then null;
  end;

  -- Não altera nem apaga dados do Diego (RLS filtra: 0 linhas).
  update public.accounts set name = 'x' where id = 'bbbbbbbb-1111-0000-0000-000000000001';
  get diagnostics n = row_count; assert n = 0, 'Carla alterou conta do Diego';
  delete from public.categories where id = 'bbbbbbbb-2222-0000-0000-000000000001';
  get diagnostics n = row_count; assert n = 0, 'Carla apagou categoria do Diego';

  -- Regras de integridade.
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, description)
      values ('income', 100, '2026-12-01', corrente, mercado, 'tipo trocado');
    raise exception 'FALHOU: receita com categoria de despesa';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, to_account_id, description)
      values ('transfer', 100, '2026-12-01', corrente, corrente, 'para si mesma');
    raise exception 'FALHOU: transferência para a mesma conta';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, description)
      values ('expense', 0, '2026-12-01', corrente, 'zero');
    raise exception 'FALHOU: valor zero aceito';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, description)
      values ('transfer', 100, '2026-12-01', corrente, 'sem destino');
    raise exception 'FALHOU: transferência sem destino';
  exception when check_violation then null;
  end;
  begin
    insert into public.accounts (name, type) values (' corrente ', 'checking');
    raise exception 'FALHOU: conta com nome repetido';
  exception when unique_violation then null;
  end;

  -- Conta com lançamentos não pode ser apagada (deve ser arquivada).
  begin
    delete from public.accounts where id = corrente;
    raise exception 'FALHOU: conta com lançamentos apagada';
  exception when foreign_key_violation then null;
  end;
end $$;
commit;

-- Diego não vê nada da Carla.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);
do $$
begin
  assert (select count(*) from public.transactions) = 0, 'Diego vê lançamentos da Carla';
  assert (select count(*) from public.accounts) = 1, 'Diego vê contas da Carla';
  assert (select count(*) from public.account_balances) = 1, 'Diego vê saldos da Carla';
end $$;
commit;

-- Visitante sem login não lê nada.
begin;
set local role anon;
do $$
begin
  perform 1 from public.transactions;
  raise exception 'FALHOU: anon leu lançamentos';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform 1 from public.account_balances;
  raise exception 'FALHOU: anon leu saldos';
exception when insufficient_privilege then null;
end $$;
commit;

-- Excluir a conta de usuário apaga tudo dele.
delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000001';
do $$
begin
  assert not exists (select 1 from public.transactions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'lançamentos sobraram';
  assert not exists (select 1 from public.accounts where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'contas sobraram';
end $$;



-- Cartões de crédito: campos próprios e dívida pelo saldo.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);
do $$
declare banco uuid; cartao uuid; mercado uuid; deve bigint;
begin
  insert into public.accounts (name, type, opening_balance_cents) values ('Banco', 'checking', 300000) returning id into banco;
  -- Já devia R$ 500 no cartão ao cadastrar.
  insert into public.accounts (name, type, opening_balance_cents, credit_limit_cents, closing_day, due_day)
    values ('Nubank', 'credit_card', -50000, 500000, 3, 10) returning id into cartao;
  insert into public.categories (kind, name) values ('expense', 'Mercado 2') returning id into mercado;
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, category_id, description)
    values ('expense', 20000, '2026-12-05', cartao, mercado, 'Compra no cartão');
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, to_account_id, description)
    values ('transfer', 50000, '2026-12-10', banco, cartao, 'Pagamento de fatura');

  select -balance_cents into deve from public.account_balances where account_id = cartao;
  assert deve = 20000, format('dívida do cartão errada: %s', deve);
  assert (select balance_cents from public.account_balances where account_id = banco) = 250000, 'pagamento não saiu do banco';

  begin
    insert into public.accounts (name, type, credit_limit_cents) values ('Conta com limite', 'checking', 1000);
    raise exception 'FALHOU: limite em conta que não é cartão';
  exception when check_violation then null;
  end;
  begin
    update public.accounts set closing_day = 40 where id = cartao;
    raise exception 'FALHOU: dia de fechamento inválido';
  exception when check_violation then null;
  end;
end $$;
commit;
-- Parcelas: grupo consistente.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);
do $$
declare cartao uuid; g uuid := gen_random_uuid();
begin
  select id into cartao from public.accounts where type = 'credit_card' limit 1;
  insert into public.transactions (kind, amount_cents, occurred_on, account_id, description, installment_group, installment_number, installment_total)
    select 'expense', 10000, ('2026-12-05'::date + (n - 1) * interval '1 month')::date, cartao, 'TV', g, n, 10 from generate_series(1, 10) n;
  assert (select count(*) from public.transactions where installment_group = g) = 10, 'parcelas não criadas';
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, description, installment_group, installment_number, installment_total)
      values ('expense', 1, '2026-12-01', cartao, 'x', g, 11, 10);
    raise exception 'FALHOU: parcela 11 de 10';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, occurred_on, account_id, description, installment_number)
      values ('expense', 1, '2026-12-01', cartao, 'x', 1);
    raise exception 'FALHOU: parcela sem grupo';
  exception when check_violation then null;
  end;
end $$;
commit;

select 'finance_rls: ok' as resultado;
