import type { AccountType, CategoryKind, TransactionKind } from "@/types/database";

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "checking", label: "Conta corrente" },
  { value: "savings", label: "Poupança" },
  { value: "cash", label: "Dinheiro em espécie" },
  { value: "credit_card", label: "Cartão de crédito" },
  { value: "investment", label: "Investimentos" },
];

export const accountTypeLabel = (t: AccountType) =>
  ACCOUNT_TYPES.find((a) => a.value === t)?.label ?? t;

export const KIND_LABEL: Record<TransactionKind, string> = {
  expense: "Despesa",
  income: "Receita",
  transfer: "Transferência",
};

export const CATEGORY_KIND_LABEL: Record<CategoryKind, string> = {
  expense: "Despesas",
  income: "Receitas",
};

/** Paleta das cores de contas e categorias (legível nos dois temas). */
export const PALETTE = [
  "#0F7B52", // verde
  "#3A5BA0", // azul
  "#7A5AA6", // roxo
  "#B4493B", // vermelho
  "#C27C2C", // laranja
  "#A68A1F", // mostarda
  "#2C8C99", // azul-petróleo
  "#5F666D", // cinza
] as const;

/**
 * Sugestões de categorias que a pessoa pode adicionar com um clique em
 * Categorias. Nada é criado sem ela pedir.
 */
export const SUGGESTED_CATEGORIES: { kind: CategoryKind; name: string; color: string }[] = [
  { kind: "income", name: "Salário", color: "#0F7B52" },
  { kind: "income", name: "Renda extra", color: "#2C8C99" },
  { kind: "income", name: "Rendimentos", color: "#3A5BA0" },
  { kind: "income", name: "Outras receitas", color: "#5F666D" },
  { kind: "expense", name: "Moradia", color: "#3A5BA0" },
  { kind: "expense", name: "Mercado", color: "#0F7B52" },
  { kind: "expense", name: "Alimentação fora", color: "#C27C2C" },
  { kind: "expense", name: "Transporte", color: "#2C8C99" },
  { kind: "expense", name: "Saúde", color: "#B4493B" },
  { kind: "expense", name: "Educação", color: "#7A5AA6" },
  { kind: "expense", name: "Lazer", color: "#A68A1F" },
  { kind: "expense", name: "Assinaturas", color: "#7A5AA6" },
  { kind: "expense", name: "Contas e serviços", color: "#5F666D" },
  { kind: "expense", name: "Compras", color: "#C27C2C" },
  { kind: "expense", name: "Outras despesas", color: "#5F666D" },
];
