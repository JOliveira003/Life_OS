import { z } from "zod";
import { isIsoDate } from "@/lib/domain/month";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido.");

export const eventSchema = z
  .object({
    title: z.string().trim().min(1, "Dê um nome ao compromisso.").max(120, "Use no máximo 120 caracteres."),
    description: z.string().max(2000, "Use no máximo 2000 caracteres."),
    allDay: z.boolean(),
    startDate: z.string().refine(isIsoDate, "Data inválida."),
    startTime: z.string(),
    endDate: z.string().refine(isIsoDate, "Data inválida."),
    endTime: z.string(),
    repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]),
    interval: z.coerce.number().int().min(1, "Mínimo 1.").max(99, "Máximo 99."),
    weekdays: z.array(z.coerce.number().int().min(0).max(6)),
    until: z
      .string()
      .transform((v) => (v === "" ? null : v))
      .refine((v) => v === null || isIsoDate(v), "Data inválida."),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Escolha uma cor."),
    reminder: z
      .string()
      .transform((v) => (v === "" ? null : Number(v)))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 10080), "Lembrete inválido."),
  })
  .superRefine((v, ctx) => {
    if (!v.allDay) {
      if (!time.safeParse(v.startTime).success) ctx.addIssue({ code: "custom", path: ["startTime"], message: "Informe o horário de início." });
      if (!time.safeParse(v.endTime).success) ctx.addIssue({ code: "custom", path: ["endTime"], message: "Informe o horário de término." });
    }
    const start = `${v.startDate}T${v.allDay ? "00:00" : v.startTime}`;
    const end = `${v.endDate}T${v.allDay ? "00:00" : v.endTime}`;
    if (end < start) ctx.addIssue({ code: "custom", path: ["endDate"], message: "O término precisa ser depois do início." });
    if (v.repeat !== "none" && v.until && v.until < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["until"], message: "A repetição precisa terminar depois do início." });
    }
  });
