import { z } from "zod";
import { isValidTimezone } from "@/lib/domain/time";

// As mesmas regras valem no navegador (atributos dos campos) e no servidor (aqui).
// O Supabase Auth também exige 8+ caracteres com letras e números
// (supabase/config.jsonc) — mantenha os dois em sincronia.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Informe um e-mail válido."));

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "Use pelo menos uma letra.")
  .regex(/\d/, "Use pelo menos um número.");

const fullName = z
  .string()
  .trim()
  .min(2, "Como podemos te chamar?")
  .max(80, "Use no máximo 80 caracteres.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Informe sua senha."),
});

export const signUpSchema = z.object({
  fullName,
  email,
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "As senhas não coincidem.",
  });

export const profileSchema = z.object({
  fullName,
  timezone: z
    .string()
    .refine(isValidTimezone, "Escolha um fuso horário da lista."),
  theme: z.enum(["system", "light", "dark"], "Escolha um tema."),
});
