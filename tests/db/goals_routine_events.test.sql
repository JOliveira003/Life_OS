-- Testes de metas, rotina, eventos e exclusão de conta.

insert into auth.users (id, email) values
  ('11112222-0000-0000-0000-000000000001', 'iris@example.com'),
  ('33334444-0000-0000-0000-000000000002', 'joao@example.com');
insert into public.goals (id, user_id, title, kind, target_cents) values
  ('33334444-5555-0000-0000-000000000001', '33334444-0000-0000-0000-000000000002', 'Meta do João', 'amount', 100000);
insert into public.routine_items (id, user_id, title, time_of_day, weekdays) values
  ('33334444-6666-0000-0000-000000000001', '33334444-0000-0000-0000-000000000002', 'Rotina do João', '07:00', '{1,2,3}');
insert into public.events (user_id, title, starts_at, ends_at) values
  ('33334444-0000-0000-0000-000000000002', 'Evento do João', now(), now() + interval '1 hour');

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11112222-0000-0000-0000-000000000001', true);
do $$
declare pc uuid; curso uuid; item uuid; n int;
begin
  insert into public.goals (title, category, kind, target_cents, monthly_plan_cents, deadline)
    values ('Computador', 'purchase', 'amount', 800000, 100000, '2027-06-30') returning id into pc;
  insert into public.goals (title, category, kind) values ('Curso de inglês', 'study', 'milestones') returning id into curso;
  insert into public.goal_contributions (goal_id, amount_cents, contributed_on) values (pc, 150000, '2026-12-01');
  insert into public.goal_contributions (goal_id, amount_cents, contributed_on) values (pc, -20000, '2026-12-02');
  insert into public.goal_milestones (goal_id, title) values (curso, 'Módulo 1');

  assert (select count(*) from public.goals) = 2, 'Iris vê metas alheias';
  assert (select sum(amount_cents) from public.goal_contributions where goal_id = pc) = 130000, 'soma de aportes errada';

  begin
    insert into public.goal_contributions (goal_id, amount_cents, contributed_on) values (curso, 100, '2026-12-01');
    raise exception 'FALHOU: aporte em meta por etapas';
  exception when check_violation then null;
  end;
  begin
    insert into public.goal_milestones (goal_id, title) values (pc, 'x');
    raise exception 'FALHOU: etapa em meta de valor';
  exception when check_violation then null;
  end;
  begin
    insert into public.goals (title, kind) values ('sem alvo', 'amount');
    raise exception 'FALHOU: meta de valor sem alvo';
  exception when check_violation then null;
  end;
  begin
    update public.goals set kind = 'milestones', target_cents = null, monthly_plan_cents = null where id = pc;
    raise exception 'FALHOU: tipo da meta mudou';
  exception when check_violation then null;
  end;
  begin
    insert into public.goal_contributions (goal_id, amount_cents, contributed_on)
      values ('33334444-5555-0000-0000-000000000001', 100, '2026-12-01');
    raise exception 'FALHOU: aporte em meta alheia';
  exception when foreign_key_violation or check_violation then null;
  end;

  -- Rotina
  insert into public.routine_items (title, time_of_day, weekdays) values ('Exercícios', '07:00', '{1,3,5}') returning id into item;
  insert into public.routine_logs (item_id, log_date) values (item, '2026-12-04');
  begin
    insert into public.routine_logs (item_id, log_date) values (item, '2026-12-04');
    raise exception 'FALHOU: dois registros no mesmo dia';
  exception when unique_violation then null;
  end;
  begin
    insert into public.routine_items (title, time_of_day, weekdays) values ('x', '07:00', '{7}');
    raise exception 'FALHOU: dia da semana inválido';
  exception when check_violation then null;
  end;
  begin
    insert into public.routine_logs (item_id, log_date) values ('33334444-6666-0000-0000-000000000001', '2026-12-04');
    raise exception 'FALHOU: registro em rotina alheia';
  exception when foreign_key_violation then null;
  end;
  assert (select count(*) from public.routine_items) = 1, 'Iris vê rotina alheia';

  -- Eventos
  insert into public.events (title, starts_at, ends_at, recur_freq, recur_weekdays)
    values ('Aula', '2026-12-07 22:00+00', '2026-12-07 23:30+00', 'weekly', '{1,3}');
  begin
    insert into public.events (title, starts_at, ends_at) values ('ao contrário', '2026-12-07 23:00+00', '2026-12-07 22:00+00');
    raise exception 'FALHOU: fim antes do início';
  exception when check_violation then null;
  end;
  begin
    insert into public.events (title, starts_at, ends_at, recur_freq, recur_weekdays)
      values ('x', now(), now(), 'daily', '{1}');
    raise exception 'FALHOU: dias da semana em repetição diária';
  exception when check_violation then null;
  end;
  assert (select count(*) from public.events) = 1, 'Iris vê eventos alheios';
  update public.events set title = 'x' where user_id = '33334444-0000-0000-0000-000000000002';
  get diagnostics n = row_count; assert n = 0, 'Iris alterou evento alheio';
end $$;

-- Excluir a própria conta apaga tudo dela e nada dos outros.
select public.delete_my_account();
commit;

do $$
begin
  assert not exists (select 1 from auth.users where id = '11112222-0000-0000-0000-000000000001'), 'conta não foi excluída';
  assert not exists (select 1 from public.goals where user_id = '11112222-0000-0000-0000-000000000001'), 'metas sobraram';
  assert not exists (select 1 from public.events where user_id = '11112222-0000-0000-0000-000000000001'), 'eventos sobraram';
  assert exists (select 1 from auth.users where id = '33334444-0000-0000-0000-000000000002'), 'apagou outra conta';
  assert (select count(*) from public.goals where user_id = '33334444-0000-0000-0000-000000000002') = 1, 'mexeu em metas alheias';
end $$;

-- Visitante sem login não consegue chamar a exclusão.
begin;
set local role anon;
do $$
begin
  perform public.delete_my_account();
  raise exception 'FALHOU: anon chamou delete_my_account';
exception when insufficient_privilege then null;
end $$;
commit;

select 'goals_routine_events: ok' as resultado;
