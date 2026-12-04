import type { Metadata } from "next";
import { Suspense } from "react";
import { requireProfile } from "@/features/auth/session";
import { EventForm } from "@/features/calendar/components/event-form";
import { FormSkeleton } from "@/components/ui/skeleton";
import { isIsoDate, todayIn } from "@/lib/domain/month";
import { PALETTE } from "@/features/finance/constants";

export const metadata: Metadata = { title: "Novo compromisso" };

export default function NewEventPage({ searchParams }: PageProps<"/agenda/novo">) {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Novo compromisso</h1>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <Suspense fallback={<FormSkeleton fields={5} />}>
          <NewEvent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function NewEvent({ searchParams }: { searchParams: PageProps<"/agenda/novo">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  const date = isIsoDate(params.data) ? params.data : todayIn(profile.timezone);
  return (
    <EventForm
      defaults={{
        title: "",
        description: "",
        allDay: false,
        startDate: date,
        startTime: "09:00",
        endDate: date,
        endTime: "10:00",
        repeat: "none",
        interval: "1",
        weekdays: [],
        until: "",
        color: PALETTE[1],
        reminder: "30",
      }}
      cancelHref={`/agenda?visao=dia&data=${date}`}
    />
  );
}
