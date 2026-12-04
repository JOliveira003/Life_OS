import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "profiles",
  "accounts",
  "categories",
  "transactions",
  "budgets",
  "task_lists",
  "tasks",
  "events",
  "routine_items",
  "routine_logs",
  "goals",
  "goal_contributions",
  "goal_milestones",
  "body_metrics",
  "body_entries",
  "meal_plan_items",
  "meal_logs",
] as const;

/** Baixa todos os dados do usuário em JSON (direito de portabilidade da LGPD). */
export async function GET() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return NextResponse.json({ erro: "Sessão expirada. Entre de novo." }, { status: 401 });
  }

  const out: Record<string, unknown> = {
    exportado_em: new Date().toISOString(),
    email: claims.claims.email ?? null,
    observacao: "Valores em centavos (ex.: 123456 = R$ 1.234,56). Datas e horários em ISO 8601 (UTC).",
  };
  for (const table of TABLES) {
    // A RLS garante que só voltam registros do próprio usuário.
    const { data, error } = await supabase.from(table).select("*");
    if (error) return NextResponse.json({ erro: `Falha ao exportar ${table}.` }, { status: 500 });
    out[table] = data;
  }

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="life-os-dados-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
