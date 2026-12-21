import Link from "next/link";
import type { ReactNode } from "react";

import { publicEntryLinks, publicNavigation } from "../services/public-content";
import { PublicHeader } from "./public-header";

export function PublicShell({
  active,
  children,
}: {
  active?: string;
  children: ReactNode;
}) {
  return (
    <div className="public-shell min-h-screen bg-canvas">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-pill focus:bg-forest focus:px-4 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>

      <PublicHeader active={active} />

      <main id="contenu">{children}</main>

      <footer className="public-footer">
        <div className="public-footer__inner">
          <div className="public-footer__brand">
            <p className="public-footer__wordmark">Mijora</p>
            <p className="public-footer__line">
              Des repères utiles au service, à la cuisine et à la caisse. Le restaurant garde la
              main sur les décisions.
            </p>
            <p className="public-footer__signature">Le restaurant garde la main.</p>
          </div>
          <div className="public-footer__cols">
            <nav aria-label="Liens de pied de page" className="public-footer__col">
              <p className="public-footer__label">Découvrir</p>
              {publicNavigation.map((link) => (
                <Link key={link.href} href={link.href} className="public-footer__link">
                  {link.label}
                </Link>
              ))}
              <Link href={publicEntryLinks.preview} className="public-footer__link">
                Connexion
              </Link>
              <Link href={publicEntryLinks.help} className="public-footer__link">
                Aide
              </Link>
            </nav>
            <nav aria-label="Informations légales" className="public-footer__col">
              <p className="public-footer__label">Le cadre</p>
              {[
                { href: "/mentions-legales", label: "Mentions légales" },
                { href: "/confidentialite", label: "Confidentialité" },
                { href: "/conditions-generales", label: "Conditions générales" },
                { href: "/retractation", label: "Rétractation" },
                { href: "/cookies", label: "Cookies et stockage" },
              ].map((link) => (
                <Link key={link.href} href={link.href} className="public-footer__link">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <div className="public-footer__bottom">
          <span>© 2026 Mijora</span>
          <span>Conçu pour les maisons qui servent.</span>
        </div>
      </footer>
    </div>
  );
}
