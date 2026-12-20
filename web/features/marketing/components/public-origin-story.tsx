"use client";

import Image from "next/image";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

/** La raison d'être de Mijora : le métier d'abord, l'outil ensuite. */
export function PublicOriginStory() {
  const ref = useRevealOnScroll<HTMLElement>();

  return (
    <section ref={ref} className="origin-story" aria-labelledby="origin-story-title">
      <div className="origin-story__grid">
        <figure className="origin-story__media" data-reveal>
          <Image
            src="/images/salle-restaurant.jpg"
            alt="Salle de restaurant dressée pour le service"
            width={1920}
            height={1280}
            sizes="(max-width: 1024px) 100vw, 52vw"
            className="origin-story__image"
          />
        </figure>

        <div className="origin-story__copy">
          <h2 id="origin-story-title" className="origin-story__title" data-reveal>
            La tech au service
            <br />
            du <em>coup de feu.</em>
          </h2>
          <p className="origin-story__text" data-reveal>
            Mijora est né autour d&apos;une table, entre gens de métier. Pas dans une salle de
            réunion. Chaque détail est pensé pour les vrais services, les vraies équipes, les
            vraies journées.
          </p>
          <p className="origin-story__signature" data-reveal>
            <span className="origin-story__monogram" aria-hidden="true">
              m.
            </span>
            <span>
              Imaginé pour les maisons indépendantes
              <br />
              et ceux qui les font vivre.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
