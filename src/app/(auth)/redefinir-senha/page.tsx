import type { Metadata } from "next";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/password-forms";

export const metadata: Metadata = { title: "Nova senha" };

// Chega-se aqui pelo link do e-mail, que já abre uma sessão temporária.
export default function ResetPasswordPage() {
  return (
    <AuthCard title="Crie uma nova senha" description="Depois disso, você entra direto no app.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
