import { z } from "zod";
import { MAX_CENTS, parseMoneyInput } from "@/lib/domain/money";
import { isIsoDate } from "@/lib/domain/month";

const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Escolha uma cor.");
const uuid = z.uuid("Registro inválido.");
const optionalUuid = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .pipe(uuid.nullable());

export const idSchema = z.object({ id: uuid });

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome à conta.").max(60, "Use no máximo 60 caracteres."),
  type: z.enum(["checking", "savings", "cash", "credit_card", "investment"], "Escolha o tipo da conta."),
  openingBalance: z
    .string()
    .transform((v, ctx) => {
      if (v.trim() === "") return 0;
      const cents = parseMoneyInput(v, { allowNegative: true });
      if (cents === null || Math.abs(cents) > MAX_CENTS) {
        ctx.addIssue({ code: "custom", message: "Valor inválido. Ex.: 1.250,00" });
        return z.NEVER;
      }
      return cents;
    }),
  color,
  // Só para cartões:
  creditLimit: z.string().transform((v, ctx) => {
    if (v.trim() === "") return null;
    const cents = parseMoneyInput(v);
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: "Limite inválido. Ex.: 5.000,00" });
      return z.NEVER;
    }
    return cents;
  }),
  closingDay: z
    .string()
    .transform((v) => (v.trim() === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 31), "Dia entre 1 e 31."),
  dueDay: z
    .string()
    .transform((v) => (v.trim() === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 31), "Dia entre 1 e 31."),
}).superRefine((v, ctx) => {
  if (v.type === "credit_card" && (v.closingDay === null) !== (v.dueDay === null)) {
    ctx.addIssue({ code: "custom", path: [v.closingDay === null ? "closingDay" : "dueDay"], message: "Informe os dois dias (fechamento e vencimento) ou nenhum." });
  }
  if (v.type === "credit_card" && v.openingBalance < 0) {
    ctx.addIssue({ code: "custom", path: ["openingBalance"], message: "Informe quanto você deve como valor positivo. Ex.: 850,00" });
  }
});

export const categorySchema = z.object({
  kind: z.enum(["income", "expense"], "Escolha se é receita ou despesa."),
  name: z.string().trim().min(1, "Dê um nome à categoria.").max(40, "Use no máximo 40 caracteres."),
  color,
});

export const transactionSchema = z
  .object({
    kind: z.enum(["expense", "income", "transfer"], "Escolha o tipo do lançamento."),
    amount: z.string().transform((v, ctx) => {
      const cents = parseMoneyInput(v);
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: "custom", message: "Informe um valor maior que zero. Ex.: 89,90" });
        return z.NEVER;
      }
      return cents;
    }),
    description: z
      .string()
      .trim()
      .min(1, "Descreva o lançamento.")
      .max(140, "Use no máximo 140 caracteres."),
    occurredOn: z.string().refine(isIsoDate, "Informe uma data válida."),
    accountId: uuid,
    toAccountId: optionalUuid,
    categoryId: optionalUuid,
    pending: z.string().optional().transform((v) => v === "on"),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "transfer") {
      if (!v.toAccountId) {
        ctx.addIssue({ code: "custom", path: ["toAccountId"], message: "Escolha a conta de destino." });
      } else if (v.toAccountId === v.accountId) {
        ctx.addIssue({ code: "custom", path: ["toAccountId"], message: "Escolha uma conta diferente da de origem." });
      }
    }
  })
  .transform((v) => ({
    kind: v.kind,
    amount_cents: v.amount,
    description: v.description,
    occurred_on: v.occurredOn,
    account_id: v.accountId,
    to_account_id: v.kind === "transfer" ? v.toAccountId : null,
    category_id: v.kind === "transfer" ? null : v.categoryId,
    status: v.pending ? ("pending" as const) : ("paid" as const),
  }));

export type TransactionInput = z.output<typeof transactionSchema>;

export const budgetSchema = z.object({
  categoryId: uuid,
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido."),
  limit: z.string().transform((v, ctx) => {
    if (v.trim() === "") return null; // vazio = remover o orçamento
    const cents = parseMoneyInput(v);
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: "Informe um valor maior que zero, ou deixe vazio." });
      return z.NEVER;
    }
    return cents;
  }),
});

export const cardPurchaseSchema = z
  .object({
    cardId: uuid,
    description: z.string().trim().min(1, "Descreva a compra.").max(120, "Use no máximo 120 caracteres."),
    amount: z.string().transform((v, ctx) => {
      const cents = parseMoneyInput(v);
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: "custom", message: "Informe um valor maior que zero. Ex.: 89,90" });
        return z.NEVER;
      }
      return cents;
    }),
    amountIs: z.enum(["total", "each"]),
    installments: z.coerce.number().int().min(1, "Mínimo 1.").max(72, "Máximo 72 parcelas."),
    firstNumber: z.coerce.number().int().min(1, "Mínimo 1."),
    date: z.string().refine(isIsoDate, "Informe uma data válida."),
    categoryId: optionalUuid,
  })
  .superRefine((v, ctx) => {
    if (v.firstNumber > v.installments) {
      ctx.addIssue({ code: "custom", path: ["firstNumber"], message: "A parcela atual não pode passar do total." });
    }
    if (v.amountIs === "total" && v.amount < v.installments) {
      ctx.addIssue({ code: "custom", path: ["amount"], message: "Valor pequeno demais para tantas parcelas." });
    }
  });

export const anticipateSchema = z.object({
  cardId: uuid,
  group: uuid,
  amount: z.string().transform((v, ctx) => {
    if (v.trim() === "") return null; // sem desconto
    const cents = parseMoneyInput(v);
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: "Valor inválido." });
      return z.NEVER;
    }
    return cents;
  }),
});
