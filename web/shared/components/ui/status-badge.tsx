import type { ReactNode } from "react";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const tones: Record<StatusTone, string> = {
  neutral: "bg-surface-muted text-ink",
  success: "bg-sage-pale text-forest-strong-text",
  warning: "bg-sun-soft text-warning-ink",
  danger: "bg-danger-surface text-danger-ink",
  sage: "bg-sage-pale text-forest-text",
  lavender: "bg-brand-tint text-ink",
};

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-[0.2rem] border-[1.5px] border-current/25 px-2.5 py-0.5 text-[0.68rem] font-bold uppercase leading-4 tracking-[0.08em] transition-colors duration-quick ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
