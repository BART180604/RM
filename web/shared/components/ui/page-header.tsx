import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header flex flex-col gap-5 border-b border-champagne/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="eyebrow mb-2 flex items-center gap-2 text-brand page-reveal__item" style={{ animationDelay: "40ms" }}>
            <span className="inline-block h-2 w-2 -rotate-6 bg-brand" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-4xl leading-[1.02] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "120ms" }}>{title}</h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft page-reveal__item" style={{ animationDelay: "190ms" }}>{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2 page-reveal__item" style={{ animationDelay: "260ms" }}>{actions}</div> : null}
    </header>
  );
}
