import type { ReactNode } from "react";

/**
 * En-tête éditorial commun aux écrans de gestion : même grammaire que
 * la vitrine du Menu (kicker à filet, titre serif, méta, actions).
 */
export function EditorialHeader({
  kicker,
  title,
  description,
  meta,
  action,
  leading,
}: {
  kicker: string;
  title: string;
  description?: string;
  meta?: ReactNode;
  action?: ReactNode;
  leading?: ReactNode;
}) {
  return (
    <header className="editorial-header">
      <div className="flex min-w-0 items-start gap-4">
        {leading ? <div className="shrink-0">{leading}</div> : null}
        <div className="min-w-0">
          <p className="editorial-header__kicker">
            <span aria-hidden="true" />
            {kicker}
          </p>
          <h1 className="editorial-header__title">{title}</h1>
          {description ? <p className="editorial-header__text">{description}</p> : null}
          {meta ? <div className="editorial-header__meta">{meta}</div> : null}
        </div>
      </div>
      {action ? <div className="editorial-header__action">{action}</div> : null}
    </header>
  );
}
