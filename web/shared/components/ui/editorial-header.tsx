import type { ReactNode } from "react";

/**
 * En-tête éditorial commun aux écrans du parcours Menu (formulaire,
 * catégories, disponibilité) : même grammaire que la vitrine.
 */
export function EditorialHeader({
  kicker,
  title,
  description,
  meta,
  action,
}: {
  kicker: string;
  title: string;
  description: string;
  meta?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="editorial-header">
      <div className="min-w-0">
        <p className="editorial-header__kicker">
          <span aria-hidden="true" />
          {kicker}
        </p>
        <h1 className="editorial-header__title">{title}</h1>
        <p className="editorial-header__text">{description}</p>
        {meta ? <div className="editorial-header__meta">{meta}</div> : null}
      </div>
      {action ? <div className="editorial-header__action">{action}</div> : null}
    </header>
  );
}
