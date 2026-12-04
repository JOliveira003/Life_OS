import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "error" | "success" | "info";

const tones: Record<Tone, string> = {
  error: "border-negative/30 bg-negative-soft text-ink",
  success: "border-accent/30 bg-accent-soft text-ink",
  info: "border-line bg-surface-2 text-ink",
};

const icons = { error: CircleAlert, success: CircleCheck, info: Info };
const iconTone: Record<Tone, string> = {
  error: "text-negative",
  success: "text-accent",
  info: "text-info",
};

export function Notice({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = icons[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-[var(--radius-control)] border px-3.5 py-3 text-sm", tones[tone], className)}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconTone[tone])} aria-hidden />
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}
