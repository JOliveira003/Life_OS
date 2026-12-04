import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import { monthRange } from "@/lib/domain/month";
import type { Account, Budget, Category, Transaction } from "@/types/database";

// Todas as consultas passam por requireUser (sessão válida) e pela RLS do banco,
// que garante que só os dados do próprio usuário voltam.

export type AccountWithBalance = Account & { balance_cents: number; projected_balance_cents: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids entram em filtros do PostgREST: só aceitamos UUIDs de verdade. */
function assertUuid(id: string) {
  if (!UUID.test(id)) notFound();
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}. (${error.message})`);
}

export const listAccounts = cache(async (): Promise<AccountWithBalance[]> => {
  await requireUser();
  const supabase = await createClient();
  const [accounts, balances] = await Promise.all([
    supabase.from("accounts").select("*").order("archived_at", { nullsFirst: true }).order("created_at"),
    supabase.from("account_balances").select("account_id, balance_cents, projected_balance_cents"),
  ]);
  if (accounts.error) fail("suas contas", accounts.error);
  if (balances.error) fail("os saldos", balances.error);
  const byId = new Map(balances.data.map((b) => [b.account_id, b]));
  return (accounts.data as Account[]).map((a) => ({
    ...a,
    balance_cents: byId.get(a.id)?.balance_cents ?? a.opening_balance_cents,
    projected_balance_cents: byId.get(a.id)?.projected_balance_cents ?? a.opening_balance_cents,
  }));
});

export const listCategories = cache(async (): Promise<Category[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("archived_at", { nullsFirst: true })
    .order("name");
  if (error) fail("suas categorias", error);
  return data as Category[];
});

export async function listTransactionsOfMonth(
  month: string,
  filter: { accountId?: string } = {},
): Promise<Transaction[]> {
  await requireUser();
  const supabase = await createClient();
  const { from, to } = monthRange(month);
  let query = supabase
    .from("transactions")
    .select("*")
    .gte("occurred_on", from)
    .lt("occurred_on", to)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (filter.accountId) {
    assertUuid(filter.accountId);
    query = query.or(`account_id.eq.${filter.accountId},to_account_id.eq.${filter.accountId}`);
  }
  const { data, error } = await query;
  if (error) fail("os lançamentos", error);
  return data as Transaction[];
}

export async function listRecentTransactions(limit: number): Promise<Transaction[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("os lançamentos recentes", error);
  return data as Transaction[];
}

export async function getTransaction(id: string): Promise<Transaction> {
  assertUuid(id);
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").select("*").eq("id", id).maybeSingle();
  if (error) fail("o lançamento", error);
  if (!data) notFound();
  return data as Transaction;
}

export async function getAccount(id: string): Promise<AccountWithBalance> {
  const account = (await listAccounts()).find((a) => a.id === id);
  if (!account) notFound();
  return account;
}

export async function getCategory(id: string): Promise<Category> {
  const category = (await listCategories()).find((c) => c.id === id);
  if (!category) notFound();
  return category;
}

export async function countTransactionsUsing(field: "account" | "category", id: string): Promise<number> {
  assertUuid(id);
  await requireUser();
  const supabase = await createClient();
  const query = supabase.from("transactions").select("id", { count: "exact", head: true });
  const { count, error } =
    field === "account"
      ? await query.or(`account_id.eq.${id},to_account_id.eq.${id}`)
      : await query.eq("category_id", id);
  if (error) fail("o uso do registro", error);
  return count ?? 0;
}

export async function listBudgets(month: string): Promise<Budget[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").select("*").eq("month", `${month}-01`);
  if (error) fail("o orçamento", error);
  return data;
}

/** Lançamentos de um intervalo de meses [fromMonth, toMonth], só as colunas dos gráficos. */
export async function listTransactionsForChart(fromMonth: string, toMonth: string) {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("kind, status, amount_cents, occurred_on")
    .gte("occurred_on", monthRange(fromMonth).from)
    .lt("occurred_on", monthRange(toMonth).to);
  if (error) fail("o histórico", error);
  return data as Pick<Transaction, "kind" | "status" | "amount_cents" | "occurred_on">[];
}

/** Movimentações que tocam os cartões desde uma data (compras, estornos e pagamentos). */
export async function listCardMoves(cardIds: string[], since: string) {
  if (cardIds.length === 0) return [];
  cardIds.forEach(assertUuid);
  await requireUser();
  const supabase = await createClient();
  const ids = cardIds.join(",");
  const { data, error } = await supabase
    .from("transactions")
    .select("kind, status, amount_cents, occurred_on, account_id, to_account_id")
    .gte("occurred_on", since)
    .or(`account_id.in.(${ids}),to_account_id.in.(${ids})`);
  if (error) fail("as faturas", error);
  return data as Pick<Transaction, "kind" | "status" | "amount_cents" | "occurred_on" | "account_id" | "to_account_id">[];
}

/** Lançamentos que tocam um cartão num intervalo [from, to): compras, estornos e pagamentos. */
export async function listCardItems(cardId: string, from: string, to: string): Promise<Transaction[]> {
  assertUuid(cardId);
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .or(`account_id.eq.${cardId},to_account_id.eq.${cardId}`)
    .gte("occurred_on", from)
    .lt("occurred_on", to)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) fail("a fatura", error);
  return data as Transaction[];
}

/** Última data de cada compra parcelada (para saber quais ainda têm parcelas futuras). */
export async function lastInstallmentDates(groups: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (groups.length === 0) return out;
  groups.forEach(assertUuid);
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").select("installment_group, occurred_on").in("installment_group", groups);
  if (error) fail("as parcelas", error);
  for (const t of data) {
    const g = t.installment_group!;
    if (!out.has(g) || t.occurred_on > out.get(g)!) out.set(g, t.occurred_on);
  }
  return out;
}

export async function listInstallmentGroup(group: string): Promise<Transaction[]> {
  assertUuid(group);
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").select("*").eq("installment_group", group).order("installment_number");
  if (error) fail("as parcelas", error);
  return data as Transaction[];
}
