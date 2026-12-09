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

      <div className="ticker justify-center text-center">
        <span>Restaurant · Service · Caisse</span>
        <span aria-hidden="true">·</span>
        <span>F CFA sans décimale</span>
      </div>

      <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex min-h-11 items-center gap-2.5"
              aria-label="RestauManager, retour à l'accueil"
            >
              <span className="flex h-10 w-10 -rotate-3 items-center justify-center rounded-[0.35rem] border-2 border-ink bg-brand text-white shadow-[3px_3px_0_var(--sun-soft)]">
                <span className="font-display text-lg leading-none">R</span>
              </span>
              <span className="flex flex-col">
                <span className="font-display text-lg leading-tight text-ink">RestauManager</span>
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-brand">
                  Le service, sans le flou
                </span>
              </span>
            </Link>
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-forest-strong lg:hidden"
            >
              Mon espace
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
                  className={`inline-flex min-h-9 items-center border-b-[3px] text-sm font-bold transition-colors ${
                    current
                      ? "border-brand text-brand"
                      : "border-transparent text-ink-soft hover:border-sun hover:text-forest-text"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href={publicEntryLinks.preview}
              className="ml-auto hidden min-h-11 items-center gap-2 rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong lg:inline-flex"
            >
              Mon espace
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenu">{children}</main>

      <footer className="border-t-[3px] border-ink bg-forest text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <p className="font-display text-3xl leading-none">RestauManager</p>
            <p className="mt-3 text-sm leading-6 text-white/80">
              Des repères utiles au service, à la cuisine et à la caisse. Le restaurant garde la
              main sur les décisions.
            </p>
            <p className="stamp mt-4 text-sun-soft">Le restaurant garde la main</p>
          </div>
          <div className="flex flex-col gap-6 sm:flex-row sm:gap-12">
            <nav aria-label="Liens de pied de page" className="flex flex-col gap-y-1">
              <p className="mb-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-sun-soft">
                Le service
              </p>
              {publicNavigation.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-9 items-center text-sm font-semibold text-white/80 transition-colors hover:text-sun-soft"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href={publicEntryLinks.preview}
                className="inline-flex min-h-9 items-center text-sm font-semibold text-white/80 transition-colors hover:text-sun-soft"
              >
                Connexion
              </Link>
              <Link
                href={publicEntryLinks.help}
                className="inline-flex min-h-9 items-center text-sm font-semibold text-white/80 transition-colors hover:text-sun-soft"
              >
                Aide
              </Link>
            </nav>
            <nav aria-label="Informations légales" className="flex flex-col gap-y-1">
              <p className="mb-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-sun-soft">
                Le cadre
              </p>
              {[
                { href: "/mentions-legales", label: "Mentions légales" },
                { href: "/confidentialite", label: "Confidentialité" },
                { href: "/conditions-generales", label: "Conditions générales" },
                { href: "/retractation", label: "Rétractation" },
                { href: "/cookies", label: "Cookies et stockage" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-9 items-center text-sm font-semibold text-white/80 transition-colors hover:text-sun-soft"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
