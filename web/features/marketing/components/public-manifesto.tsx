"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/**
 * Manifeste éditorial : grand titre serif, colonne de texte, lien souligné.
 * L'apparition est déclenchée à l'entrée dans le viewport, uniquement si
 * l'utilisateur n'a pas demandé de réduire les animations. Sans JS, tout
 * le texte reste lisible.
 */
export function PublicManifesto({ href }: { href: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(node.querySelectorAll<HTMLElement>("[data-reveal]"));
    for (const target of targets) {
      target.style.opacity = "0";
      target.style.transform = "translateY(16px)";
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        targets.forEach((target, index) => {
          target.animate(
            [
              { opacity: 0, transform: "translateY(16px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 760,
              delay: index * 80,
              easing: "cubic-bezier(0.22, 0.8, 0.24, 1)",
              fill: "both",
            },
          );
        });
        observer.disconnect();
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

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
            Rencontrer votre nouvel allié
          </Link>
        </div>
      </div>
    </section>
  );
}
