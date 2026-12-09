/**
 * Affichage minimal du Lot 1 : identité, thème et sections prévues.
 * Le storefront Luxury Dining complet arrive au lot 2.
 */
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
