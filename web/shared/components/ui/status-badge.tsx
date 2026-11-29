import type { ReactNode } from "react";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const tones: Record<StatusTone, string> = {
  neutral: "bg-surface-muted text-ink",
  success: "bg-sage-pale text-forest-strong",
  warning: "bg-[#f6ead1] text-[#6f470d]",
  danger: "bg-[#f7dedb] text-[#82251f]",
  sage: "bg-sage-pale text-forest",
  lavender: "bg-lavender-pale text-[#4b3c6b]",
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
