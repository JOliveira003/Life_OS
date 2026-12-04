import { z } from "zod";
import { parseMoneyInput } from "@/lib/domain/money";
import { isIsoDate } from "@/lib/domain/month";

const money = (label: string, { optional }: { optional: boolean }) =>
  z.string().transform((v, ctx) => {
    if (v.trim() === "") {
      if (optional) return null;
      ctx.addIssue({ code: "custom", message: `Informe ${label}.` });
      return z.NEVER;
    }
    const cents = parseMoneyInput(v);
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: "Valor inválido. Ex.: 8.000,00" });
      return z.NEVER;
    }
    return cents;
  });

const optionalDate = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isIsoDate(v), "Data inválida.");

const base = {
  title: z.string().trim().min(1, "Dê um nome à meta.").max(100, "Use no máximo 100 caracteres."),
  category: z.enum(["financial", "professional", "personal", "study", "health", "purchase", "travel"], "Escolha a categoria."),
  deadline: optionalDate,
  notes: z.string().max(2000, "Use no máximo 2000 caracteres."),
};

export const goalCreateSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("amount"),
    target: money("o valor da meta", { optional: false }),
    monthlyPlan: money("o aporte mensal", { optional: true }),
    initialSaved: money("o valor guardado", { optional: true }),
  }),
  z.object({ ...base, kind: z.literal("milestones") }),
]);

export const goalUpdateSchema = z.object({
  ...base,
  target: money("o valor da meta", { optional: true }),
  monthlyPlan: money("o aporte mensal", { optional: true }),
});

export const contributionSchema = z.object({
  goalId: z.uuid(),
  direction: z.enum(["in", "out"]),
  amount: money("o valor", { optional: false }),
  contributedOn: z.string().refine(isIsoDate, "Data inválida."),
  note: z.string().trim().max(140, "Use no máximo 140 caracteres."),
});

export const milestoneSchema = z.object({
  goalId: z.uuid(),
  title: z.string().trim().min(1, "Escreva a etapa.").max(140, "Use no máximo 140 caracteres."),
});
