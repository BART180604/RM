"use client";

import { useSyncExternalStore } from "react";
import type { SiteNavigationProps } from "../types/site-template.types";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
}

/**
 * Navigation flottante, indépendante du hero : verre translucide au repos,
 * surface plus affirmée dès que la page défile.
 */
export function LuxuryNavigation({
  identity,
  links,
  ctaHref,
  ctaLabel,
  themeControl,
}: SiteNavigationProps) {
  const scrolled = useSyncExternalStore(
    subscribe,
    () => window.scrollY > 24,
    () => false,
  );

  return (
    <header className={`site-luxury-nav ${scrolled ? "is-scrolled" : ""}`}>
      <div className="site-luxury-nav__inner">
        <a href="#contenu" className="site-luxury-nav__brand">
          <span className="site-luxury-nav__monogram" aria-hidden="true">
            {identity.monogram}
          </span>
          <span className="site-luxury-nav__name">{identity.name}</span>
        </a>

        <nav aria-label="Navigation du restaurant" className="site-luxury-nav__links">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        {themeControl}
        <a href={ctaHref} className="site-luxury-nav__cta">
          {ctaLabel}
        </a>
      </div>
    </header>
  );
}
