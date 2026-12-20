"use client";

import type { ComponentType } from "react";
import {
  CalendarCheckIcon,
  FinanceIcon,
  RecipeIcon,
} from "@/shared/components/icons";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

const features: Array<{
  index: string;
  label: string;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  {
    index: "01",
    label: "La salle",
    title: "Vos réservations, sans le casse-tête.",
    text: "Services, tables et clients au même endroit. Le plan de salle reste lisible, les couverts mieux accueillis.",
    icon: CalendarCheckIcon,
  },
  {
    index: "02",
    label: "La cuisine",
    title: "Le stock juste. Au bon moment.",
    text: "Suivez les mouvements, anticipez les ruptures et gardez un œil sur les coûts. La cuisine tourne, rien ne se perd.",
    icon: RecipeIcon,
  },
  {
    index: "03",
    label: "Les chiffres",
    title: "Votre restaurant, en un coup d’œil.",
    text: "Chiffre d’affaires, marge, plats qui partent : les bons indicateurs, sans tableur à rallonge.",
    icon: FinanceIcon,
  },
];

/** Bande à trois colonnes après le manifeste : des promesses, pas de faux liens. */
export function PublicFeatureBand() {
  const ref = useRevealOnScroll<HTMLElement>();

  return (
    <section ref={ref} className="feature-band" aria-labelledby="feature-band-title">
      <div className="feature-band__head">
        <h2 id="feature-band-title" className="feature-band__title" data-reveal>
          Tout le restaurant.
          <em>Un seul endroit.</em>
        </h2>
        <p className="feature-band__intro" data-reveal>
          Des outils utiles, pas une usine à gaz. Mijora s’adapte à votre quotidien,
          pas l’inverse.
        </p>
      </div>

      <div className="feature-band__grid">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <article key={feature.index} className="feature-band__item" data-reveal>
              <p className="feature-band__meta">
                <span className="feature-band__icon" aria-hidden="true">
                  <Icon className="h-4 w-4" />
                </span>
                {feature.index} — {feature.label}
              </p>
              <h3 className="feature-band__item-title">{feature.title}</h3>
              <p className="feature-band__item-text">{feature.text}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
