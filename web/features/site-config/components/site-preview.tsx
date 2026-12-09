import type { SiteConfig } from "../types/site-config.types";

/**
 * Affichage minimal du Lot 1 : identité, thème et sections prévues.
 * Le storefront Luxury Dining complet arrive au lot 2.
 */
export function SitePreview({
  config,
  themeLabel,
  typographyLabel,
  variant = "public",
  publicHref,
}: {
  config: SiteConfig;
  themeLabel: string;
  typographyLabel: string;
  variant?: "public" | "preview";
  publicHref?: string;
}) {
  const visibleSections = [...config.sections]
    .filter((section) => section.visible)
    .sort((left, right) => left.order - right.order);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-16 sm:px-10">
      <p className="site-eyebrow">
        {variant === "preview" ? "Aperçu privé · brouillon" : "Site du restaurant"}
      </p>

      <h1 className="site-display mt-4 text-5xl leading-[0.95] sm:text-7xl">
        {config.identity.name}
        {config.hero.accent ? (
          <em className="site-display-accent"> {config.hero.accent}</em>
        ) : null}
      </h1>

      {config.identity.tagline ? (
        <p className="site-display mt-3 text-xl italic text-[var(--site-ink-soft)]">
          {config.identity.tagline}
        </p>
      ) : null}

      <p className="mt-6 max-w-xl text-sm leading-7 text-[var(--site-ink-soft)]">
        {config.hero.description ||
          config.identity.description ||
          "Le storefront Luxury Dining arrive au lot 2."}
      </p>

      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-ink-soft)]">
        Carte en ligne bientôt disponible
      </p>

      <dl className="site-meta mt-10 grid gap-4 border-t border-[var(--site-border)] pt-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt>Template</dt>
          <dd>Luxury Dining</dd>
        </div>
        <div>
          <dt>Thème</dt>
          <dd>{themeLabel}</dd>
        </div>
        <div>
          <dt>Typographie</dt>
          <dd>{typographyLabel}</dd>
        </div>
        <div>
          <dt>Sections visibles</dt>
          <dd>{visibleSections.length} sur {config.sections.length}</dd>
        </div>
      </dl>

      <p className="mt-8 text-[0.68rem] leading-5 text-[var(--site-ink-soft)]">
        Montants entiers en F CFA · établissement principal · aucune donnée client n&apos;est exposée
        sur cette page.
      </p>

      {variant === "preview" && publicHref ? (
        <p className="mt-4">
          <a
            href={publicHref}
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--site-border)] px-4 text-xs font-semibold text-[var(--site-ink)] transition-colors hover:bg-[var(--site-accent-soft)]"
          >
            Voir la version publique
          </a>
        </p>
      ) : null}
    </main>
  );
}

export function SiteNotice({
  eyebrow,
  title,
  text,
  actionHref,
  actionLabel,
}: {
  eyebrow: string;
  title: string;
  text: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16 sm:px-10">
      <p className="site-eyebrow">{eyebrow}</p>
      <h1 className="site-display mt-4 text-4xl leading-[1.02] sm:text-6xl">{title}</h1>
      <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--site-ink-soft)]">{text}</p>
      {actionHref && actionLabel ? (
        <p className="mt-8">
          <a
            href={actionHref}
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--site-border)] px-4 text-sm font-semibold text-[var(--site-ink)] transition-colors hover:bg-[var(--site-accent-soft)]"
          >
            {actionLabel}
          </a>
        </p>
      ) : null}
    </main>
  );
}
