import { z } from "zod";

export const routineItemSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome à atividade.").max(80, "Use no máximo 80 caracteres."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário, ex.: 07:00"),
  duration: z
    .string()
    .transform((v) => (v.trim() === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 1440), "Duração em minutos, de 1 a 1440."),
  weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Escolha pelo menos um dia."),
  active: z.boolean(),
});
