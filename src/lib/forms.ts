import { z } from "zod";

/** Estado devolvido pelas Server Actions de formulário (usado com useActionState). */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Valores enviados, para o formulário não "esvaziar" após um erro. Nunca inclui senhas. */
  values?: Record<string, string>;
  /** Muda a cada sucesso: usado como key para recomeçar um formulário limpo. */
  nonce?: string;
};

export const idle: FormState = { status: "idle" };

export function fieldErrorsOf(error: z.ZodError): FormState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as FormState["fieldErrors"];
}

/** Lê campos de texto do FormData (ignora arquivos). */
export function textFields(formData: FormData, names: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of names) {
    const v = formData.get(name);
    out[name] = typeof v === "string" ? v : "";
  }
  return out;
}
