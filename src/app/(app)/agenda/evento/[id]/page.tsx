import type { Metadata } from "next";
import { Suspense } from "react";
import { requireProfile } from "@/features/auth/session";
import { getEvent } from "@/features/calendar/queries";
import { deleteEvent, deleteOccurrence } from "@/features/calendar/actions";
import { EventForm } from "@/features/calendar/components/event-form";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FormSkeleton } from "@/components/ui/skeleton";
import { dayHeading, isIsoDate } from "@/lib/domain/month";
import { describeRecurrence } from "@/lib/domain/recurrence";
import { zonedParts } from "@/lib/domain/zoned";
import { OccurrenceDelete } from "@/features/calendar/components/occurrence-delete";

export const metadata: Metadata = { title: "Compromisso" };

export default function EventPage({ params, searchParams }: PageProps<"/agenda/evento/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <EventDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EventDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/agenda/evento/[id]">["params"];
  searchParams: PageProps<"/agenda/evento/[id]">["searchParams"];
}) {
  const [{ id }, sp, profile] = await Promise.all([params, searchParams, requireProfile()]);
  const ev = await getEvent(id);
  const tz = profile.timezone;
  const s = zonedParts(new Date(ev.starts_at), tz);
  const e = zonedParts(new Date(ev.ends_at), tz);
  const occurrence = isIsoDate(sp.data) ? sp.data : null;
  const recurrence = describeRecurrence({ ...ev, recur_weekdays: ev.recur_weekdays });

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{ev.title}</h1>
        {recurrence && (
          <p className="mt-1 text-sm text-muted">
            {recurrence}. As alterações abaixo valem para <strong className="font-medium text-ink">toda a série</strong>.
          </p>
        )}
      </div>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <EventForm
          defaults={{
            id: ev.id,
            title: ev.title,
            description: ev.description,
            allDay: ev.all_day,
            startDate: s.date,
            startTime: s.time,
            endDate: e.date,
            endTime: e.time,
            repeat: ev.recur_freq ?? "none",
            interval: String(ev.recur_interval),
            weekdays: ev.recur_weekdays ?? [],
            until: ev.recur_until ?? "",
            color: ev.color,
            reminder: ev.reminder_minutes === null ? "" : String(ev.reminder_minutes),
          }}
          cancelHref={`/agenda?visao=dia&data=${occurrence ?? s.date}`}
        />
      </div>
      <section className="flex flex-wrap gap-2 border-t border-line pt-6">
        {ev.recur_freq && occurrence && (
          <OccurrenceDelete action={deleteOccurrence} id={ev.id} date={occurrence} label={`Excluir só ${dayHeading(occurrence)}`} />
        )}
        <ConfirmDelete action={deleteEvent} id={ev.id} label={ev.recur_freq ? "Excluir toda a série" : "Excluir compromisso"} />
      </section>
    </>
  );
}
