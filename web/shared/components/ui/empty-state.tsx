import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-surface/70 px-6 py-10 text-center">
      {icon ? <div className="text-forest">{icon}</div> : null}
      <h3 className="font-display text-xl text-ink">{title}</h3>
      <p className="max-w-md text-sm text-ink-soft">{description}</p>
      {action}
    </div>
  );
}
