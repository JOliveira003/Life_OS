-- Life OS — Compras parceladas
-- Cada parcela é um lançamento (despesa no cartão) com a data em que cai na fatura.
-- As parcelas de uma mesma compra compartilham installment_group.

alter table public.transactions
  add column installment_group uuid,
  add column installment_number smallint,
  add column installment_total smallint;

alter table public.transactions
  add constraint transactions_installments_consistent check (
    (installment_group is null and installment_number is null and installment_total is null)
    or (installment_group is not null and installment_total between 1 and 72
        and installment_number between 1 and installment_total)
  );

create index transactions_installment_group_idx on public.transactions (installment_group)
  where installment_group is not null;
