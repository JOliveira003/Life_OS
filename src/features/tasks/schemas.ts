import { z } from "zod";
import { isIsoDate } from "@/lib/domain/month";

const uuid = z.uuid("Registro inválido.");
const optionalUuid = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .pipe(uuid.nullable());
const optionalDate = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isIsoDate(v), "Data inválida.");
const priority = z.coerce.number().int().min(0).max(3);
const title = z.string().trim().min(1, "Escreva a tarefa.").max(200, "Use no máximo 200 caracteres.");

export const quickTaskSchema = z.object({
  title,
  listId: optionalUuid,
  dueDate: optionalDate,
  priority,
});

export const taskSchema = z.object({
  title,
  notes: z.string().max(2000, "Use no máximo 2000 caracteres."),
  listId: optionalUuid,
  dueDate: optionalDate,
  priority,
});

export const subtaskSchema = z.object({ parentId: uuid, title });

export const listSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome à lista.").max(40, "Use no máximo 40 caracteres."),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Escolha uma cor."),
});
