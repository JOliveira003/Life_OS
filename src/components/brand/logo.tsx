import { cn } from "@/lib/cn";

/**
 * Marca provisória: um anel incompleto (o dia ainda em andamento) com o
 * trecho já percorrido em verde, ao lado do nome.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="var(--line-strong)" strokeWidth="3" />
        <path
          d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">Life OS</span>
    </span>
  );
}
