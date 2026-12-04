import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Telas só para quem NÃO está logado (quem já entrou vai para o Início).
const GUEST_ONLY = ["/entrar", "/criar-conta", "/recuperar-senha"];
// Telas abertas a todos.
const PUBLIC = ["/", "/auth", "/privacidade", "/termos"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) =>
    p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`),
  );
}

/**
 * Checagem otimista: só redireciona com base na sessão do cookie.
 * A proteção real dos dados é a RLS do banco, e cada página e Server Action
 * confere o usuário de novo (src/features/auth/session.ts).
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = new URLSearchParams(params).toString();
    const res = NextResponse.redirect(url);
    // Preserva cookies de sessão renovados nesta requisição.
    for (const cookie of response.cookies.getAll()) res.cookies.set(cookie);
    return res;
  };

  if (userId && matches(pathname, GUEST_ONLY)) {
    return redirectTo("/inicio");
  }

  if (!userId && !matches(pathname, GUEST_ONLY) && !matches(pathname, PUBLIC)) {
    return redirectTo("/entrar", { next: `${pathname}${search}` });
  }

  return response;
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e imagens.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
