"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { safeNextPath } from "@/lib/domain/navigation";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schemas";

const GENERIC_ERROR = "Algo deu errado do nosso lado. Tente de novo em instantes.";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = textFields(formData, ["email", "password", "next"]);
  const values = { email: raw.email };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Confirme seu e-mail antes de entrar. O link está na mensagem que enviamos no cadastro.",
        values,
      };
    }
    if (error.code === "invalid_credentials") {
      return { status: "error", message: "E-mail ou senha incorretos.", values };
    }
    if (error.status === 429) {
      return { status: "error", message: "Muitas tentativas. Aguarde alguns minutos.", values };
    }
    return { status: "error", message: GENERIC_ERROR, values };
  }

  redirect(safeNextPath(raw.next));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = textFields(formData, ["fullName", "email", "password"]);
  const values = { fullName: raw.fullName, email: raw.email };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/onboarding`,
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return {
        status: "error",
        fieldErrors: { password: ["Senha fraca: use 8+ caracteres com letras e números."] },
        values,
      };
    }
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      // Mesma resposta do sucesso: não revelamos quais e-mails têm conta.
      return checkYourEmail();
    }
    if (error.status === 429) {
      return { status: "error", message: "Muitas tentativas. Aguarde alguns minutos.", values };
    }
    return { status: "error", message: GENERIC_ERROR, values };
  }

  // Se a confirmação de e-mail estiver desligada no projeto, já existe sessão.
  if (data.session) redirect("/onboarding");

  return checkYourEmail();
}

function checkYourEmail(): FormState {
  return {
    status: "success",
    message:
      "Enviamos um link de confirmação para o seu e-mail. Abra a mensagem para ativar a conta.",
  };
}

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = textFields(formData, ["email"]);
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/redefinir-senha`,
  });

  if (error?.status === 429) {
    return { status: "error", message: "Muitas tentativas. Aguarde alguns minutos.", values: raw };
  }

  // Resposta igual exista ou não a conta.
  return {
    status: "success",
    message: "Se houver uma conta com esse e-mail, você vai receber um link para criar uma nova senha.",
  };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = textFields(formData, ["password", "confirm"]);
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return {
      status: "error",
      message: "O link expirou. Peça um novo em “Esqueci minha senha”.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { status: "error", fieldErrors: { password: ["Escolha uma senha diferente da atual."] } };
    }
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: ["Senha fraca: use 8+ caracteres com letras e números."] } };
    }
    if (error.code === "reauthentication_needed") {
      return { status: "error", message: "Por segurança, peça um novo link em “Esqueci minha senha”." };
    }
    return { status: "error", message: GENERIC_ERROR };
  }

  redirect("/inicio?aviso=senha-alterada");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
