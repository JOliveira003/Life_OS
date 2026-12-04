-- Testes de tarefas: isolamento, hierarquia e efeitos de exclusão.

insert into auth.users (id, email) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'gabi@example.com'),
  ('ffffffff-0000-0000-0000-000000000002', 'hugo@example.com');
insert into public.task_lists (id, user_id, name) values
  ('ffffffff-1111-0000-0000-000000000001', 'ffffffff-0000-0000-0000-000000000002', 'Lista do Hugo');
insert into public.tasks (id, user_id, title) values
  ('ffffffff-3333-0000-0000-000000000001', 'ffffffff-0000-0000-0000-000000000002', 'Tarefa do Hugo');

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'eeeeeeee-0000-0000-0000-000000000001', true);
do $$
declare casa uuid; trabalho uuid; t uuid; sub uuid; sub2 uuid; n int;
begin
  insert into public.task_lists (name) values ('Casa') returning id into casa;
  insert into public.task_lists (name) values ('Trabalho') returning id into trabalho;
  insert into public.tasks (title, list_id, priority, due_date) values ('Pagar contas', casa, 3, current_date - 1) returning id into t;
  insert into public.tasks (title, parent_id) values ('Luz', t) returning id into sub;
  insert into public.tasks (title, parent_id) values ('Água', t) returning id into sub2;

  assert (select count(*) from public.tasks) = 3, 'Gabi vê tarefas de outra pessoa';
  assert (select count(*) from public.task_lists) = 2, 'Gabi vê listas de outra pessoa';
  assert (select list_id from public.tasks where id = sub) = casa, 'subtarefa não herdou a lista';

  -- Mover a tarefa leva as subtarefas.
  update public.tasks set list_id = trabalho where id = t;
  assert (select count(*) from public.tasks where parent_id = t and list_id = trabalho) = 2, 'subtarefas não acompanharam a lista';

  -- Só um nível.
  begin
    insert into public.tasks (title, parent_id) values ('Neta', sub);
    raise exception 'FALHOU: subtarefa de subtarefa';
  exception when check_violation then null;
  end;
  begin
    update public.tasks set parent_id = sub2 where id = t;
    raise exception 'FALHOU: tarefa com filhas virou subtarefa';
  exception when check_violation then null;
  end;

  -- Não usa lista nem tarefa do Hugo.
  begin
    insert into public.tasks (title, list_id) values ('x', 'ffffffff-1111-0000-0000-000000000001');
    raise exception 'FALHOU: tarefa em lista alheia';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.tasks (title, parent_id) values ('x', 'ffffffff-3333-0000-0000-000000000001');
    raise exception 'FALHOU: subtarefa de tarefa alheia';
  exception when foreign_key_violation or check_violation then null;
  end;
  update public.tasks set title = 'x' where id = 'ffffffff-3333-0000-0000-000000000001';
  get diagnostics n = row_count; assert n = 0, 'Gabi alterou tarefa do Hugo';

  begin
    insert into public.tasks (title, priority) values ('x', 9);
    raise exception 'FALHOU: prioridade inválida';
  exception when check_violation then null;
  end;

  -- Apagar a lista devolve as tarefas para a Entrada, sem apagá-las.
  delete from public.task_lists where id = trabalho;
  assert (select count(*) from public.tasks where list_id is null) = 3, 'tarefas não voltaram para a Entrada';

  -- Apagar a tarefa apaga as subtarefas.
  delete from public.tasks where id = t;
  assert (select count(*) from public.tasks) = 0, 'subtarefas ficaram órfãs';
end $$;
commit;

-- Hugo continua com os dados dele intactos.
do $$
begin
  assert (select count(*) from public.tasks where user_id = 'ffffffff-0000-0000-0000-000000000002') = 1, 'tarefa do Hugo sumiu';
  assert (select title from public.tasks where id = 'ffffffff-3333-0000-0000-000000000001') = 'Tarefa do Hugo', 'tarefa do Hugo foi alterada';
end $$;

select 'tasks_rls: ok' as resultado;
