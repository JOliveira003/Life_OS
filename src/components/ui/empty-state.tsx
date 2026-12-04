import Link from "next/link";
import { buttonClass } from "./button-styles";

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && (
        <Link href={action.href} className={buttonClass("primary", "mt-5")}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
