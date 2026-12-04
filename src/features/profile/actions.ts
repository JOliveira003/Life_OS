"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import { profileSchema } from "@/features/auth/schemas";
import { fieldErrorsOf, textFields, type FormState } from "@/lib/forms";
import { THEME_COOKIE, THEME_COOKIE_MAX_AGE } from "@/lib/theme";
import type { ThemePreference } from "@/types/database";

const FIELDS = ["fullName", "timezone", "theme"];

async function rememberTheme(theme: ThemePreference) {
  const store = await cookies();
  if (theme === "system") {
    store.delete(THEME_COOKIE);
  } else {
    store.set(THEME_COOKIE, theme, {
      path: "/",
      maxAge: THEME_COOKIE_MAX_AGE,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: false, // o script de tema precisa ler antes da pintura
    });
  }
}

async function persistProfile(formData: FormData, extra: { onboarded?: boolean } = {}) {
  const user = await requireUser();
  const values = textFields(formData, FIELDS);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false as const, state: { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values } satisfies FormState };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      timezone: parsed.data.timezone,
      theme: parsed.data.theme,
      ...(extra.onboarded ? { onboarded_at: new Date().toISOString() } : {}),
    })
    .eq("id", user.id);

  if (error) {
    return {
      ok: false as const,
      state: { status: "error", message: "Não foi possível salvar. Tente de novo.", values } satisfies FormState,
    };
  }

  await rememberTheme(parsed.data.theme);
  revalidatePath("/", "layout");
  return { ok: true as const, values };
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await persistProfile(formData);
  if (!result.ok) return result.state;
  return { status: "success", message: "Alterações salvas.", values: result.values };
}

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await persistProfile(formData, { onboarded: true });
  if (!result.ok) return result.state;
  redirect("/inicio");
}
