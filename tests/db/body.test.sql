-- Testes do módulo Corpo: isolamento e regras.

insert into auth.users (id, email) values
  ('55556666-0000-0000-0000-000000000001', 'lia@example.com'),
  ('77778888-0000-0000-0000-000000000002', 'mauro@example.com');
insert into public.body_metrics (id, user_id, name, unit) values
  ('77778888-1111-0000-0000-000000000001', '77778888-0000-0000-0000-000000000002', 'Peso', 'kg');
insert into public.meal_plan_items (id, user_id, title, time_of_day) values
  ('77778888-2222-0000-0000-000000000001', '77778888-0000-0000-0000-000000000002', 'Almoço do Mauro', '12:00');

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '55556666-0000-0000-0000-000000000001', true);
do $$
declare peso uuid; cafe uuid; n int;
begin
  insert into public.body_metrics (name, unit) values ('Peso', 'kg') returning id into peso;
  insert into public.body_entries (metric_id, measured_on, value) values (peso, '2026-12-01', 72.4);
  -- Mesmo dia: atualiza em vez de duplicar.
  insert into public.body_entries (metric_id, measured_on, value) values (peso, '2026-12-01', 72.1)
    on conflict (metric_id, measured_on) do update set value = excluded.value;
  assert (select value from public.body_entries where metric_id = peso) = 72.1, 'upsert do registro falhou';
  assert (select count(*) from public.body_metrics) = 1, 'Lia vê medidas alheias';

  begin
    insert into public.body_entries (metric_id, measured_on, value) values (peso, '2026-12-02', 0);
    raise exception 'FALHOU: valor zero aceito';
  exception when check_violation then null;
  end;
  begin
    insert into public.body_entries (metric_id, measured_on, value) values ('77778888-1111-0000-0000-000000000001', '2026-12-02', 80);
    raise exception 'FALHOU: registro em medida alheia';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.body_metrics (name, unit) values (' peso ', 'kg');
    raise exception 'FALHOU: medida com nome repetido';
  exception when unique_violation then null;
  end;

  insert into public.meal_plan_items (title, time_of_day, description) values ('Café da manhã', '07:30', 'Ovos e fruta') returning id into cafe;
  insert into public.meal_logs (item_id, log_date, status) values (cafe, '2026-12-04', 'followed');
  begin
    insert into public.meal_logs (item_id, log_date, status) values (cafe, '2026-12-04', 'partial');
    raise exception 'FALHOU: dois registros da mesma refeição no dia';
  exception when unique_violation then null;
  end;
  begin
    insert into public.meal_logs (item_id, log_date, status) values (cafe, '2026-12-05', 'talvez');
    raise exception 'FALHOU: status inválido';
  exception when check_violation then null;
  end;
  begin
    insert into public.meal_logs (item_id, log_date, status) values ('77778888-2222-0000-0000-000000000001', '2026-12-04', 'followed');
    raise exception 'FALHOU: registro em refeição alheia';
  exception when foreign_key_violation then null;
  end;
  update public.meal_plan_items set title = 'x' where id = '77778888-2222-0000-0000-000000000001';
  get diagnostics n = row_count; assert n = 0, 'Lia alterou o plano do Mauro';

  -- Apagar a medida apaga os registros dela.
  delete from public.body_metrics where id = peso;
  assert (select count(*) from public.body_entries) = 0, 'registros ficaram órfãos';
end $$;
commit;

select 'body: ok' as resultado;
