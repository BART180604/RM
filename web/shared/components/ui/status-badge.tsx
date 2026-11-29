import type { ReactNode } from "react";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const tones: Record<StatusTone, string> = {
  neutral: "bg-surface-muted text-ink",
  success: "bg-sage-pale text-forest-strong",
  warning: "bg-warning-surface text-warning-ink",
  danger: "bg-danger-surface text-danger-ink",
  sage: "bg-sage-pale text-forest",
  lavender: "bg-lavender-pale text-lavender-ink",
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
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
