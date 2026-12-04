import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/domain/navigation";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Destino dos links enviados por e-mail (confirmação de conta e nova senha).
 * Aceita os dois formatos do Supabase:
 *  - ?code=…               (modelo de e-mail padrão; mesmo navegador do cadastro)
 *  - ?token_hash=…&type=…  (modelo personalizado; funciona em qualquer aparelho)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  }

  const target = request.nextUrl.clone();
  target.search = "";
  if (ok) {
    const destination = new URL(next, request.nextUrl.origin);
    target.pathname = destination.pathname;
    target.search = destination.search;
  } else {
    target.pathname = "/entrar";
    target.searchParams.set("aviso", "link-invalido");
  }
  return NextResponse.redirect(target);
}
