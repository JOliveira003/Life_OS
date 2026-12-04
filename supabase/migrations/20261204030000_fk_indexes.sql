-- Índices que cobrem as chaves estrangeiras compostas (id, user_id).
-- Substituem os índices de coluna única criados antes.

drop index if exists public.transactions_account_idx;
drop index if exists public.transactions_to_account_idx;
drop index if exists public.transactions_category_idx;
drop index if exists public.budgets_category_idx;

create index transactions_account_user_idx on public.transactions (account_id, user_id);
create index transactions_to_account_user_idx on public.transactions (to_account_id, user_id);
create index transactions_category_user_idx on public.transactions (category_id, user_id);
create index budgets_category_user_idx on public.budgets (category_id, user_id);
