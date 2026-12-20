"use client";

import Link from "next/link";
import { ChatIcon, ChevronDownIcon } from "@/shared/components/icons";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

type FaqItem = { id: string; question: string; answer: string };

/** Dernière section : bande d'appel sombre puis questions fréquentes. */
export function PublicClosing({
  items,
  href,
}: {
  items: readonly FaqItem[];
  href: string;
}) {
  const ref = useRevealOnScroll<HTMLDivElement>();

  return (
    <div ref={ref} className="closing">
      <section className="closing__band" aria-labelledby="closing-title">
        <div className="closing__band-inner">
          <h2 id="closing-title" className="closing__title" data-reveal>
            Votre restaurant est unique.
            <em>Votre outil devrait l’être aussi.</em>
          </h2>
          <div className="closing__aside" data-reveal>
            <p>
              Pas de grille incompréhensible ni de fonctionnalités dont vous ne vous servirez
              jamais. Parlons de votre établissement et trouvons la bonne formule.
            </p>
            <Link href={href} className="closing__cta">
              Parlons de votre projet
            </Link>
          </div>
        </div>
      </section>

      <section className="faq" aria-labelledby="faq-title">
        <div className="faq__grid">
          <div className="faq__intro-block">
            <h2 id="faq-title" className="faq__title" data-reveal>
              Avant le <em>premier service.</em>
            </h2>
            <p className="faq__intro" data-reveal>
              Une question qui ne figure pas ici ? On est de vrais gens, on aime parler resto.
            </p>
            <Link href={href} className="faq__contact" data-reveal>
              <ChatIcon className="h-4 w-4" />
              Parlons de votre projet
            </Link>
          </div>

          <div className="faq__items">
            {items.map((item) => (
              <details key={item.id} className="faq__item" data-reveal>
                <summary className="faq__summary">
                  {item.question}
                  <ChevronDownIcon className="faq__chevron" />
                </summary>
                <p className="faq__answer">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
