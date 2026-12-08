import type { ReactNode } from "react";

/**
 * En-tête éditorial commun aux écrans du parcours Menu (formulaire,
 * catégories, disponibilité) : même grammaire que la vitrine.
 */
export function MenuEditorialHeader({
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
    <header className="menu-editorial-header">
      <div className="min-w-0">
        <p className="menu-editorial-header__kicker">
          <span aria-hidden="true" />
          {kicker}
        </p>
        <h1 className="menu-editorial-header__title">{title}</h1>
        <p className="menu-editorial-header__text">{description}</p>
        {meta ? <div className="menu-editorial-header__meta">{meta}</div> : null}
      </div>
      {action ? <div className="menu-editorial-header__action">{action}</div> : null}
    </header>
  );
}
