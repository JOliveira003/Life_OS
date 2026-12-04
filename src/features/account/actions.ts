"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import type { FormState } from "@/lib/forms";

/** Exclui a conta e todos os dados. Exige digitar EXCLUIR. */
export async function deleteMyAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { status: "error", fieldErrors: { confirm: ["Digite EXCLUIR para confirmar."] } };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { status: "error", message: "Não foi possível excluir a conta agora. Tente de novo." };
  // A sessão deixou de valer; limpa os cookies deste navegador.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?conta=excluida");
}
