"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/features/auth/session";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { accountSchema, anticipateSchema, budgetSchema, cardPurchaseSchema, categorySchema, idSchema, transactionSchema } from "./schemas";
import { cardCycle, planInstallments } from "@/lib/domain/cards";
import { isMonth, shiftMonth, todayIn } from "@/lib/domain/month";
import { SUGGESTED_CATEGORIES } from "./constants";

type DbError = { code?: string; message: string } | null;

function refresh() {
  revalidatePath("/financas", "layout");
  revalidatePath("/inicio");
}

/** Traduz erros do banco em mensagens que a pessoa entende. */
function dbMessage(error: NonNullable<DbError>, what: "conta" | "categoria" | "lançamento"): string {
  switch (error.code) {
    case "23505":
      return what === "conta"
        ? "Você já tem uma conta ativa com esse nome."
        : "Você já tem uma categoria desse tipo com esse nome.";
    case "23503":
      return what === "lançamento"
        ? "A conta ou a categoria escolhida não existe mais. Recarregue a página."
        : `Essa ${what} tem lançamentos. Arquive em vez de excluir.`;
    case "23514":
      return error.message.includes("outro tipo")
        ? "A categoria escolhida é de outro tipo de lançamento."
        : "Algum valor está fora do permitido. Confira os campos.";
    default:
      return "Não foi possível salvar agora. Tente de novo.";
  }
}

function idFrom(formData: FormData): string | null {
  const parsed = idSchema.safeParse({ id: formData.get("id") });
  return parsed.success ? parsed.data.id : null;
}

// ---------------------------------------------------------------------------
// Contas
// ---------------------------------------------------------------------------
const ACCOUNT_FIELDS = ["name", "type", "openingBalance", "color", "creditLimit", "closingDay", "dueDay"];

export async function saveAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ACCOUNT_FIELDS);
  const id = formData.get("id") ? idFrom(formData) : null;
  if (formData.get("id") && !id) return { status: "error", message: "Conta não encontrada.", values };

  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const isCard = parsed.data.type === "credit_card";
  const row = {
    name: parsed.data.name,
    type: parsed.data.type,
    // No cartão, a pessoa informa quanto DEVE (positivo); guardamos como saldo negativo.
    opening_balance_cents: isCard ? -parsed.data.openingBalance : parsed.data.openingBalance,
    color: parsed.data.color,
    credit_limit_cents: isCard ? parsed.data.creditLimit : null,
    closing_day: isCard ? parsed.data.closingDay : null,
    due_day: isCard ? parsed.data.dueDay : null,
  };
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("accounts").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("accounts").insert(row).select("id").single();

  if (error) {
    const fieldErrors = error.code === "23505" ? { name: [dbMessage(error, "conta")] } : undefined;
    return { status: "error", message: fieldErrors ? undefined : dbMessage(error, "conta"), fieldErrors, values };
  }
  if (!data) return { status: "error", message: "Conta não encontrada.", values };

  refresh();
  redirect(isCard ? `/financas/cartoes/${data.id}` : "/financas/contas");
}

export async function setAccountArchived(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const archive = formData.get("archive") === "1";
  const supabase = await createClient();
  await supabase.from("accounts").update({ archived_at: archive ? new Date().toISOString() : null }).eq("id", id);
  refresh();
  redirect("/financas/contas");
}

export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Conta não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error) return { status: "error", message: dbMessage(error, "conta") };
  refresh();
  redirect("/financas/contas");
}

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------
const CATEGORY_FIELDS = ["kind", "name", "color"];

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, CATEGORY_FIELDS);
  const id = formData.get("id") ? idFrom(formData) : null;
  if (formData.get("id") && !id) return { status: "error", message: "Categoria não encontrada.", values };

  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const supabase = await createClient();
  // O tipo (receita/despesa) não muda depois de criada: lançamentos dependem dele.
  const { data, error } = id
    ? await supabase
        .from("categories")
        .update({ name: parsed.data.name, color: parsed.data.color })
        .eq("id", id)
        .select("id")
        .maybeSingle()
    : await supabase.from("categories").insert(parsed.data).select("id").single();

  if (error) {
    const fieldErrors = error.code === "23505" ? { name: [dbMessage(error, "categoria")] } : undefined;
    return { status: "error", message: fieldErrors ? undefined : dbMessage(error, "categoria"), fieldErrors, values };
  }
  if (!data) return { status: "error", message: "Categoria não encontrada.", values };

  refresh();
  if (id) redirect("/financas/categorias");
  // Criação rápida na própria lista: limpa o nome e continua na página.
  return {
    status: "success",
    message: `Categoria “${parsed.data.name}” criada.`,
    values: { kind: values.kind, name: "", color: values.color },
    nonce: crypto.randomUUID(),
  };
}

export async function setCategoryArchived(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const archive = formData.get("archive") === "1";
  const supabase = await createClient();
  await supabase.from("categories").update({ archived_at: archive ? new Date().toISOString() : null }).eq("id", id);
  refresh();
  redirect("/financas/categorias");
}

export async function deleteCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Categoria não encontrada." };
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) return { status: "error", message: dbMessage(error, "categoria") };
  refresh();
  redirect("/financas/categorias");
}

/** Adiciona as categorias sugeridas que a pessoa ainda não tem (pelo nome). */
export async function addSuggestedCategories() {
  await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase.from("categories").select("kind, name").is("archived_at", null);
  const have = new Set((existing ?? []).map((c) => `${c.kind}:${c.name.trim().toLowerCase()}`));
  const missing = SUGGESTED_CATEGORIES.filter((c) => !have.has(`${c.kind}:${c.name.toLowerCase()}`));
  if (missing.length) await supabase.from("categories").insert(missing);
  refresh();
}

// ---------------------------------------------------------------------------
// Lançamentos
// ---------------------------------------------------------------------------
const TRANSACTION_FIELDS = ["kind", "amount", "description", "occurredOn", "accountId", "toAccountId", "categoryId", "pending"];

export async function saveTransaction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, TRANSACTION_FIELDS);
  const id = formData.get("id") ? idFrom(formData) : null;
  if (formData.get("id") && !id) return { status: "error", message: "Lançamento não encontrado.", values };

  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("transactions").update(parsed.data).eq("id", id).select("id").maybeSingle()
    : await supabase.from("transactions").insert(parsed.data).select("id").single();

  if (error) return { status: "error", message: dbMessage(error, "lançamento"), values };
  if (!data) return { status: "error", message: "Lançamento não encontrado.", values };

  refresh();
  const month = parsed.data.occurred_on.slice(0, 7);
  if (formData.get("another") === "1") {
    // "Salvar e lançar outro": mantém tipo, conta e data; limpa o resto.
    return {
      status: "success",
      message: "Lançamento salvo. Pode lançar o próximo.",
      values: { kind: values.kind, accountId: values.accountId, occurredOn: values.occurredOn, toAccountId: values.toAccountId, amount: "", description: "", categoryId: "", pending: "" },
      nonce: crypto.randomUUID(),
    };
  }
  redirect(`/financas/lancamentos?mes=${month}`);
}

export async function deleteTransaction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return { status: "error", message: "Lançamento não encontrado." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").delete().eq("id", id).select("occurred_on").maybeSingle();
  if (error) return { status: "error", message: "Não foi possível excluir agora. Tente de novo." };
  refresh();
  redirect(`/financas/lancamentos${data ? `?mes=${data.occurred_on.slice(0, 7)}` : ""}`);
}

/** Marca um lançamento previsto como pago/recebido (ou volta a previsto). */
export async function setTransactionPaid(formData: FormData) {
  await requireUser();
  const id = idFrom(formData);
  if (!id) return;
  const paid = formData.get("paid") === "1";
  const supabase = await createClient();
  await supabase.from("transactions").update({ status: paid ? "paid" : "pending" }).eq("id", id);
  refresh();
}

// ---------------------------------------------------------------------------
// Orçamento
// ---------------------------------------------------------------------------
export async function setBudget(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["categoryId", "month", "limit"]);
  const parsed = budgetSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };

  const { categoryId, month, limit } = parsed.data;
  const supabase = await createClient();
  const { error } =
    limit === null
      ? await supabase.from("budgets").delete().eq("category_id", categoryId).eq("month", `${month}-01`)
      : await supabase
          .from("budgets")
          .upsert(
            { category_id: categoryId, month: `${month}-01`, limit_cents: limit },
            { onConflict: "user_id,category_id,month" },
          );
  if (error) {
    return {
      status: "error",
      message: error.code === "23514" ? "Orçamento só vale para categorias de despesa." : "Não foi possível salvar agora.",
      values,
    };
  }
  revalidatePath("/financas", "layout");
  return { status: "success", message: limit === null ? "Removido" : "Salvo", values, nonce: crypto.randomUUID() };
}

/** Copia os limites do mês anterior para as categorias que ainda não têm limite neste mês. */
export async function copyPreviousBudgets(formData: FormData) {
  await requireUser();
  const month = formData.get("month");
  if (!isMonth(month)) return;
  const supabase = await createClient();
  const [{ data: previous }, { data: current }] = await Promise.all([
    supabase.from("budgets").select("category_id, limit_cents").eq("month", `${shiftMonth(month, -1)}-01`),
    supabase.from("budgets").select("category_id").eq("month", `${month}-01`),
  ]);
  const have = new Set((current ?? []).map((b) => b.category_id));
  const rows = (previous ?? [])
    .filter((b) => !have.has(b.category_id))
    .map((b) => ({ category_id: b.category_id, limit_cents: b.limit_cents, month: `${month}-01` }));
  if (rows.length) await supabase.from("budgets").insert(rows);
  revalidatePath("/financas", "layout");
}

// ---------------------------------------------------------------------------
// Cartões: compras (à vista ou parceladas), antecipação e exclusão
// ---------------------------------------------------------------------------
function refreshCard(cardId: string) {
  refresh();
  revalidatePath(`/financas/cartoes/${cardId}`);
}

export async function addCardPurchase(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = textFields(formData, ["cardId", "description", "amount", "amountIs", "installments", "firstNumber", "date", "categoryId"]);
  const parsed = cardPurchaseSchema.safeParse({
    ...values,
    amountIs: values.amountIs || "total",
    installments: values.installments || "1",
    firstNumber: values.firstNumber || "1",
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const p = parsed.data;

  const supabase = await createClient();
  const { data: card } = await supabase.from("accounts").select("id, type").eq("id", p.cardId).maybeSingle();
  if (!card || card.type !== "credit_card") return { status: "error", message: "Cartão não encontrado.", values };

  const plan = planInstallments({
    amountCents: p.amount,
    amountIs: p.installments === 1 ? "total" : p.amountIs,
    total: p.installments,
    firstNumber: p.installments === 1 ? 1 : p.firstNumber,
    firstDate: p.date,
  });
  const group = p.installments > 1 ? crypto.randomUUID() : null;
  const rows = plan.map((x) => ({
    kind: "expense" as const,
    status: "paid" as const,
    account_id: p.cardId,
    category_id: p.categoryId,
    description: p.description,
    amount_cents: x.amountCents,
    occurred_on: x.date,
    installment_group: group,
    installment_number: group ? x.number : null,
    installment_total: group ? p.installments : null,
  }));
  const { error } = await supabase.from("transactions").insert(rows);
  if (error) return { status: "error", message: dbMessage(error, "lançamento"), values };

  refreshCard(p.cardId);
  const msg =
    p.installments === 1
      ? `Compra “${p.description}” lançada.`
      : `Compra “${p.description}” lançada em ${plan.length} ${plan.length === 1 ? "parcela" : "parcelas"} (${plan[0]!.number}/${p.installments} a ${p.installments}/${p.installments}).`;
  return {
    status: "success",
    message: msg,
    values: { cardId: p.cardId, date: values.date, description: "", amount: "", amountIs: "total", installments: "1", firstNumber: "1", categoryId: "" },
    nonce: crypto.randomUUID(),
  };
}

/**
 * Antecipa as parcelas futuras de uma compra: apaga as que cairiam nas próximas
 * faturas e lança uma só, hoje, com o valor informado (com desconto) ou a soma delas.
 */
export async function anticipateInstallments(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const values = textFields(formData, ["cardId", "group", "amount"]);
  const parsed = anticipateSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  const { cardId, group, amount } = parsed.data;

  const supabase = await createClient();
  const [{ data: card }, { data: items, error }] = await Promise.all([
    supabase.from("accounts").select("id, closing_day").eq("id", cardId).maybeSingle(),
    supabase.from("transactions").select("*").eq("installment_group", group).eq("account_id", cardId).order("installment_number"),
  ]);
  if (error || !card || !items?.length) return { status: "error", message: "Compra não encontrada.", values };

  const today = todayIn(profile.timezone);
  const firstFuture = card.closing_day ? cardCycle(today, card.closing_day, card.closing_day).nextClosing : addDaysIso(today, 1);
  const future = items.filter((t) => t.occurred_on >= firstFuture);
  if (future.length === 0) return { status: "error", message: "Não há parcelas futuras para antecipar.", values };

  const sum = future.reduce((s, t) => s + t.amount_cents, 0);
  const value = amount ?? sum;
  if (value > sum) return { status: "error", fieldErrors: { amount: ["O valor antecipado não pode ser maior que a soma das parcelas."] }, values };
  const first = future[0]!;
  const last = future.at(-1)!;

  const { error: delErr } = await supabase.from("transactions").delete().in("id", future.map((t) => t.id));
  if (delErr) return { status: "error", message: "Não foi possível antecipar agora.", values };
  const { error: insErr } = await supabase.from("transactions").insert({
    kind: "expense",
    status: "paid",
    account_id: cardId,
    category_id: first.category_id,
    description:
      first.installment_number === last.installment_number
        ? `${first.description} (antecipação da parcela ${first.installment_number})`
        : `${first.description} (antecipação das parcelas ${first.installment_number} a ${last.installment_number})`,
    amount_cents: value,
    occurred_on: today,
  });
  if (insErr) {
    // Tenta desfazer: recoloca as parcelas apagadas.
    await supabase.from("transactions").insert(
      future.map((t) => ({
        kind: t.kind,
        status: t.status,
        account_id: t.account_id,
        category_id: t.category_id,
        description: t.description,
        amount_cents: t.amount_cents,
        occurred_on: t.occurred_on,
        installment_group: t.installment_group,
        installment_number: t.installment_number,
        installment_total: t.installment_total,
      })),
    );
    return { status: "error", message: "Não foi possível antecipar agora.", values };
  }
  refreshCard(cardId);
  redirect(`/financas/cartoes/${cardId}?aviso=antecipado`);
}

/** Exclui a compra inteira (todas as parcelas). */
export async function deleteInstallmentGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const group = formData.get("id");
  if (typeof group !== "string" || !idSchema.safeParse({ id: group }).success) return { status: "error", message: "Compra não encontrada." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").delete().eq("installment_group", group).select("account_id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir agora." };
  refreshCard(data[0]!.account_id);
  redirect(`/financas/cartoes/${data[0]!.account_id}`);
}

function addDaysIso(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
