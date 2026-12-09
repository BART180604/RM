import type { OrderStatuses } from "../types/order-draft";
import { statusEntries, statusLabel, statusTone } from "../services/status-labels";

const toneClasses = {
  neutral: "bg-surface-muted text-ink-soft",
  success: "bg-sage-pale text-forest-strong-text",
  warning: "bg-warning-surface text-warning-ink",
  danger: "bg-danger-surface text-danger-ink",
  sage: "bg-sage-pale text-forest-text",
  lavender: "bg-brand-tint text-ink",
} as const;

export function OrderStatusSummary({
  statuses,
  compact = false,
}: {
  statuses: OrderStatuses;
  compact?: boolean;
}) {
  return (
    <dl className={`grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4 ${compact ? "" : "border-t border-line-soft pt-4"}`}>
      {statusEntries(statuses).map((entry) => (
        <div key={entry.key} className="min-w-0">
          <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">{entry.label}</dt>
          <dd className="mt-1.5">
            <span
              className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[0.7rem] font-semibold leading-4 ${toneClasses[statusTone(entry.value)]}`}
            >
              <span className="truncate">{statusLabel(entry.value)}</span>
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
