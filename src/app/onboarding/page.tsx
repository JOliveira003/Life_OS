import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { FormSkeleton } from "@/components/ui/skeleton";
import { requireProfile } from "@/features/auth/session";
import { completeOnboarding } from "@/features/profile/actions";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { BRAZIL_TIMEZONES, DEFAULT_TIMEZONE, otherTimezones } from "@/lib/domain/time";

export const metadata: Metadata = { title: "Boas-vindas" };

export default function OnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-4 sm:pt-12">
        <div className="w-full max-w-md">
          <p className="text-sm font-medium text-accent">Boas-vindas</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Vamos ajustar o básico</h1>
          <p className="mt-1.5 text-sm text-muted">Leva menos de um minuto e dá para mudar depois em Configurações.</p>
          <div className="mt-8 rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-8">
            <Suspense fallback={<FormSkeleton fields={3} />}>
              <Onboarding />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}

async function Onboarding() {
  const profile = await requireProfile();
  if (profile.onboarded_at) redirect("/inicio");
  return (
    <ProfileForm
      action={completeOnboarding}
      defaults={{ fullName: profile.full_name, timezone: profile.timezone || DEFAULT_TIMEZONE, theme: profile.theme }}
      brazilTimezones={BRAZIL_TIMEZONES}
      otherTimezones={otherTimezones()}
      submitLabel="Começar"
      detectTimezone
    />
  );
}
