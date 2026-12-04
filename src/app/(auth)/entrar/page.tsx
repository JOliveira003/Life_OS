import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <AuthCard
      title="Entrar"
      description="Bem-vindo de volta."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href="/criar-conta" className="font-medium text-ink underline-offset-4 hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}
