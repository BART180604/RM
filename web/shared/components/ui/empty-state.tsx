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
    <div className="relative flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-10 text-center shadow-soft">
      <span className="stamp text-brand" aria-hidden="true">
        Vide
      </span>
      {icon ? <div className="mt-1 text-forest-text">{icon}</div> : null}
      <h3 className="font-display text-2xl leading-tight text-ink">{title}</h3>
      <p className="max-w-md text-sm leading-6 text-ink-soft">{description}</p>
      {action}
    </div>
  );
}
