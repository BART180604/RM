import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/shared/components/icons";
import { publicEntryLinks, publicNavigation } from "../services/public-content";

export function PublicShell({
  active,
  children,
}: {
  active?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-pill focus:bg-forest focus:px-4 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>

      <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex min-h-11 items-center gap-2.5"
              aria-label="RestauManager, retour à la présentation"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
                <span className="font-display text-lg leading-none">R</span>
              </span>
              <span className="flex flex-col">
                <span className="font-display text-lg leading-tight text-ink">RestauManager</span>
                <span className="eyebrow text-brand">Aperçu local</span>
              </span>
            </Link>
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-strong lg:hidden"
            >
              Ouvrir l&apos;aperçu
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          <nav aria-label="Navigation publique" className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {publicNavigation.map((link) => {
              const current = active === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={`inline-flex min-h-9 items-center border-b-2 text-sm font-semibold transition-colors ${
                    current
                      ? "border-brand text-brand"
                      : "border-transparent text-ink-soft hover:text-forest"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href={publicEntryLinks.preview}
              className="ml-auto hidden min-h-11 items-center gap-2 rounded-pill bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong lg:inline-flex"
            >
              Ouvrir l&apos;aperçu
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenu">{children}</main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <p className="font-display text-xl text-ink">RestauManager</p>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Aperçu local en cours de cadrage avec un restaurant pilote. Les écrans utilisent des
              données fictives. Aucun paiement, aucune invitation et aucune écriture serveur ne sont
              produits.
            </p>
          </div>
          <nav aria-label="Liens de pied de page" className="flex flex-wrap gap-x-5 gap-y-2">
            {publicNavigation.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-9 items-center text-sm font-semibold text-ink-soft transition-colors hover:text-forest"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-9 items-center text-sm font-semibold text-ink-soft transition-colors hover:text-forest"
            >
              Connexion
            </Link>
            <Link
              href={publicEntryLinks.help}
              className="inline-flex min-h-9 items-center text-sm font-semibold text-ink-soft transition-colors hover:text-forest"
            >
              Aide
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
