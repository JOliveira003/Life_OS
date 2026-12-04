-- Life OS — Tarefas: listas, tarefas e subtarefas (um nível)

create table public.task_lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 40),
  color       text not null default '#3A5BA0' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);

create index task_lists_user_idx on public.task_lists (user_id);
create unique index task_lists_user_name_uq on public.task_lists (user_id, lower(trim(name)));

create trigger task_lists_set_updated_at
  before update on public.task_lists
  for each row execute function public.set_updated_at();

create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  list_id       uuid,          -- null = Entrada (sem lista)
  parent_id     uuid,          -- preenchido = subtarefa
  title         text not null check (char_length(trim(title)) between 1 and 200),
  notes         text not null default '' check (char_length(notes) <= 2000),
  priority      smallint not null default 0 check (priority between 0 and 3), -- 0 nenhuma, 1 baixa, 2 média, 3 alta
  due_date      date,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id),
  -- Apagar a lista devolve as tarefas para a Entrada (só list_id vira null).
  foreign key (list_id, user_id) references public.task_lists (id, user_id) on delete set null (list_id),
  -- Apagar a tarefa apaga as subtarefas.
  foreign key (parent_id, user_id) references public.tasks (id, user_id) on delete cascade,
  check (parent_id is null or parent_id <> id)
);

create index tasks_user_open_idx on public.tasks (user_id, completed_at, due_date);
create index tasks_list_user_idx on public.tasks (list_id, user_id);
create index tasks_parent_user_idx on public.tasks (parent_id, user_id);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Subtarefas: só um nível, e herdam a lista da tarefa principal.
create or replace function public.tasks_enforce_hierarchy()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent record;
begin
  if new.parent_id is not null then
    select t.parent_id, t.list_id into parent from public.tasks t where t.id = new.parent_id;
    if parent.parent_id is not null then
      raise exception 'Subtarefas não podem ter subtarefas.' using errcode = 'check_violation';
    end if;
    if exists (select 1 from public.tasks c where c.parent_id = new.id) then
      raise exception 'Uma tarefa com subtarefas não pode virar subtarefa.' using errcode = 'check_violation';
    end if;
    new.list_id := parent.list_id;
  end if;
  return new;
end;
$$;

create trigger tasks_enforce_hierarchy
  before insert or update of parent_id, list_id on public.tasks
  for each row execute function public.tasks_enforce_hierarchy();

-- Mudar a lista de uma tarefa leva as subtarefas junto.
create or replace function public.tasks_propagate_list()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is null and new.list_id is distinct from old.list_id then
    update public.tasks set list_id = new.list_id where parent_id = new.id;
  end if;
  return null;
end;
$$;

create trigger tasks_propagate_list
  after update of list_id on public.tasks
  for each row execute function public.tasks_propagate_list();

alter table public.task_lists enable row level security;
alter table public.tasks enable row level security;

create policy "listas: dono" on public.task_lists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "tarefas: dono" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.task_lists, public.tasks from anon;
revoke truncate, references, trigger on table public.task_lists, public.tasks from authenticated;
grant select, insert, update, delete on table public.task_lists, public.tasks to authenticated;
