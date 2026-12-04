import type { Metadata } from "next";
import { Suspense } from "react";
import { requireProfile } from "@/features/auth/session";
import { listAccounts } from "@/features/finance/queries";
import { cardSummaries } from "@/features/finance/cards";
import { CardsPanel } from "@/features/finance/components/cards-panel";
import { ListSkeleton } from "@/components/ui/page-skeleton";
import { todayIn } from "@/lib/domain/month";

export const metadata: Metadata = { title: "Cartões" };

export default function CardsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Cards />
    </Suspense>
  );
}

async function Cards() {
  const [profile, accounts] = await Promise.all([requireProfile(), listAccounts()]);
  const cards = await cardSummaries(accounts, todayIn(profile.timezone));
  return <CardsPanel cards={cards} />;
}
