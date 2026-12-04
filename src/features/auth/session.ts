import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type SessionUser = { id: string; email: string };

/**
 * Camada de acesso à sessão: o único lugar que decide "quem está logado".
 * Sem sessão válida, manda para /entrar. Deduplicado por requisição.
 */
export const requireUser = cache(async (): Promise<SessionUser> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/entrar");
  return { id: claims.sub, email: (claims.email as string | undefined) ?? "" };
});

/** Perfil do usuário logado (a RLS garante que só o dele é visível). */
export const requireProfile = cache(async (): Promise<Profile> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (error || !data) {
    throw new Error("Não foi possível carregar seu perfil. Tente novamente em instantes.");
  }
  return data as Profile;
});
