import { ArrowRightIcon } from "@/shared/components/icons";
import type { SiteHeroProps } from "../types/site-template.types";
import { SiteImage } from "../../storefront/components/site-image";

export function LuxuryHero({ identity, hero, menuHref }: SiteHeroProps) {
  const image = hero.imagePath ?? identity.logoPath;

  return (
    <section className="site-luxury-hero" aria-labelledby="site-hero-title">
      <svg
        className="site-luxury-hero__sprig"
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M10 110C45 88 78 58 110 16" />
        <path d="M34 93c-3-11 1-19 11-24 2 10-3 18-11 24Z" />
        <path d="M55 74c-2-10 3-18 12-22 1 9-4 16-12 22Z" />
        <path d="M76 54c-1-9 4-16 12-19 0 8-4 14-12 19Z" />
        <path d="M66 66c8 2 16 0 21-6-7-5-15-3-21 6Z" />
        <path d="M45 84c8 2 16 0 21-6-7-5-15-3-21 6Z" />
      </svg>

      <div className="site-luxury-hero__content">
        <p className="site-luxury-hero__eyebrow">{hero.eyebrow || "La maison"}</p>
        <h1 id="site-hero-title" className="site-luxury-hero__title">
          {hero.title || identity.name}
          {hero.accent ? <em> {hero.accent}</em> : null}
        </h1>
        <p className="site-luxury-hero__text">
          {hero.description || identity.description || identity.tagline}
        </p>
        <a href={hero.ctaHref || menuHref} className="site-luxury-hero__cta">
          {hero.ctaLabel || "Découvrir la carte"}
          <ArrowRightIcon className="h-4 w-4" />
        </a>
      </div>

      <div className="site-luxury-hero__media">
        <SiteImage
          path={image}
          alt={`Visuel de ${identity.name}`}
          monogram={identity.monogram}
          className="site-luxury-hero__circle motion-unfold"
        />
      </div>
    </section>
  );
}
