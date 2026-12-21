"use client";

import Link from "next/link";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

/**
 * Manifeste éditorial : grand titre serif, colonne de texte, lien souligné.
 * Sans JS ou avec prefers-reduced-motion, tout le texte reste lisible.
 */
export function PublicManifesto({ href }: { href: string }) {
  const ref = useRevealOnScroll<HTMLElement>();

  return (
    <section ref={ref} className="manifesto" aria-labelledby="manifesto-title">
      <div className="manifesto__grid">
        <h2 id="manifesto-title" className="manifesto__title">
          <span data-reveal>Vous avez ouvert</span>
          <span data-reveal>un restaurant.</span>
          <em data-reveal>Pas un bureau.</em>
        </h2>

        <div className="manifesto__copy">
          <p data-reveal>
            Les réservations dans un carnet. Le stock dans un tableur. Les chiffres dans la
            tête. Ça vous parle ?
          </p>
          <p data-reveal>
            Mijora rassemble l&apos;essentiel de votre gestion dans un outil simple, pour
            retrouver du temps en salle — et l&apos;esprit libre en cuisine.
          </p>
          <Link href={href} className="manifesto__link" data-reveal>
            Voir comment Mijora s&apos;organise
          </Link>
        </div>
      </div>
    </section>
  );
}
