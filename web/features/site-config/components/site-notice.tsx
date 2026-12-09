import { resolveSiteTheme } from "../../site-themes/services/site-theme";
import { SiteSurface } from "../../site-themes/components/site-surface";

/**
 * Message de site sans contenu public (non publié, brouillon absent).
 * Aucune donnée de travail n'est affichée ici.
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

export function UnpublishedSite({ tenantName }: { tenantName: string }) {
  return (
    <SiteSurface theme={resolveSiteTheme("pure-white-gold", "instrument-dm")}>
      <SiteNotice
        eyebrow={tenantName}
        title="Le site de ce restaurant n'est pas encore publié."
        text="La carte en ligne ouvrira après publication par l'équipe du restaurant. Aucune version de travail n'est visible par le public."
      />
    </SiteSurface>
  );
}
