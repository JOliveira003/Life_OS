import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { requireProfile, requireUser } from "@/features/auth/session";
import { signOut } from "@/features/auth/actions";
import { saveProfile } from "@/features/profile/actions";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { Button } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/skeleton";
import { BRAZIL_TIMEZONES, otherTimezones } from "@/lib/domain/time";

export const metadata: Metadata = { title: "Configurações" };

export default function SettingsPage() {
  return (
    <div className="max-w-xl space-y-10">
      <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const [user, profile] = await Promise.all([requireUser(), requireProfile()]);
  return (
    <>
      <section aria-labelledby="perfil" className="space-y-5">
        <h2 id="perfil" className="text-base font-semibold">Perfil</h2>
        <ProfileForm
          action={saveProfile}
          defaults={{ fullName: profile.full_name, timezone: profile.timezone, theme: profile.theme }}
          brazilTimezones={BRAZIL_TIMEZONES}
          otherTimezones={otherTimezones()}
          submitLabel="Salvar alterações"
        />
      </section>

      <section aria-labelledby="conta" className="space-y-4 border-t border-line pt-8">
        <h2 id="conta" className="text-base font-semibold">Conta</h2>
        <dl className="text-sm">
          <dt className="text-muted">E-mail</dt>
          <dd className="mt-0.5 font-medium">{user.email}</dd>
        </dl>
        <form action={signOut}>
          <Button type="submit" variant="secondary">
            <LogOut className="size-4" aria-hidden />
            Sair da conta
          </Button>
        </form>
      </section>
    </>
  );
}
