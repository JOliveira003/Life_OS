import { Suspense } from "react";
import { SectionTabs, SectionTabsFallback, type SectionTab } from "@/components/layout/section-tabs";

const TABS: SectionTab[] = [
  { href: "/corpo", label: "Visão geral", exact: true },
  { href: "/corpo/plano", label: "Plano alimentar" },
  { href: "/corpo/comparar", label: "Comparar" },
  { href: "/corpo/historico", label: "Histórico" },
  { href: "/corpo/medidas", label: "Medidas" },
];

export default function BodyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Corpo</h1>
      <Suspense fallback={<SectionTabsFallback tabs={TABS} label="Seções de corpo" />}>
        <SectionTabs tabs={TABS} label="Seções de corpo" />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}
