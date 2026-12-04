-- Life OS — Cartões de crédito
-- Um cartão é uma conta do tipo credit_card. O saldo dele (negativo) é o quanto se deve:
-- compras (despesas no cartão) aumentam a dívida; pagamentos de fatura são
-- transferências de uma conta para o cartão e a diminuem.

alter table public.accounts
  add column credit_limit_cents bigint check (credit_limit_cents > 0 and credit_limit_cents <= 100000000000),
  add column closing_day smallint check (closing_day between 1 and 31),
  add column due_day smallint check (due_day between 1 and 31);

-- Esses campos só fazem sentido em cartões.
alter table public.accounts
  add constraint accounts_card_fields_only_on_cards
  check (type = 'credit_card' or (credit_limit_cents is null and closing_day is null and due_day is null));
