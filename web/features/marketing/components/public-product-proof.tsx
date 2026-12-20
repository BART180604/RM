"use client";

import Image from "next/image";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

const menuRows = [
  { name: "Poulet braisé", detail: "Attiéké, sauce maison", price: "2 500 F" },
  { name: "Salade du jardin", detail: "Herbes fraîches, citron", price: "1 800 F" },
  { name: "Poisson grillé", detail: "Riz parfumé, légumes", price: "3 200 F" },
];

const legend = [
  ["01", "Identité"],
  ["02", "Carte"],
  ["03", "Réservation"],
];

const swatches = [
  "var(--forest)",
  "var(--brand)",
  "var(--sun-soft)",
  "var(--canvas)",
];

/**
 * Scène produit : une seule photo, le reste en typographie et en
 * composants d'interface. Aucun avis, aucune capture inventée.
 */
export function PublicProductProof() {
  const ref = useRevealOnScroll<HTMLElement>();

  return (
    <section ref={ref} className="product-proof" aria-labelledby="product-proof-title">
      <div className="product-proof__head">
        <h2 id="product-proof-title" className="product-proof__title" data-reveal>
          Votre site. Votre carte.
          <br />
          <em>Vos réservations.</em>
        </h2>
        <p className="product-proof__intro" data-reveal>
          Une seule identité, du grand écran au téléphone du client. Tout se règle au même
          endroit, sans ressaisie.
        </p>
      </div>

      <div className="product-proof__stage">
        <div className="product-proof__browser" data-reveal="scale">
          <div className="product-proof__bar">
            <span className="product-proof__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="product-proof__url">le-palmier.mijora.app</span>
            <span className="product-proof__seal">Aperçu</span>
          </div>

          <div className="product-proof__screen">
            <div className="product-proof__site-head">
              <p className="product-proof__site-name">Le Palmier</p>
              <nav className="product-proof__site-nav" aria-hidden="true">
                <span>La maison</span>
                <span>La carte</span>
                <span>Réserver</span>
              </nav>
            </div>

            <div className="product-proof__hero">
              <div className="product-proof__hero-copy">
                <p className="product-proof__hero-title">
                  Une cuisine de saison,
                  <br />
                  <em>servie sans détour.</em>
                </p>
                <p className="product-proof__hero-text">
                  Le service, la carte et les réservations au même endroit.
                </p>
                <span className="product-proof__hero-cta">Voir la carte</span>
              </div>
              <div className="product-proof__hero-media">
                <Image
                  src="/images/chicken-braise-demo-plate.jpg"
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 40vw, 18vw"
                  className="object-cover"
                />
              </div>
            </div>

            <ul className="product-proof__rows">
              {menuRows.map((row) => (
                <li key={row.name} className="product-proof__row">
                  <span className="product-proof__row-main">
                    <span className="product-proof__row-name">{row.name}</span>
                    <span className="product-proof__row-detail">{row.detail}</span>
                  </span>
                  <span className="product-proof__row-price">{row.price}</span>
                </li>
              ))}
            </ul>

            <div className="product-proof__reserve">
              <span>Réserver une table</span>
              <span className="product-proof__reserve-slot">Ce soir · 19:30</span>
            </div>
          </div>
        </div>

        <div className="product-proof__phone" data-reveal="right" aria-hidden="true">
          <span className="product-proof__phone-notch" />
          <div className="product-proof__phone-screen">
            <p className="product-proof__phone-brand">Le Palmier</p>
            <p className="product-proof__phone-title">Réserver une table</p>
            <div className="product-proof__phone-fields">
              {[
                ["Date", "20 déc."],
                ["Heure", "19:30"],
                ["Couverts", "2"],
              ].map(([label, value]) => (
                <div key={label} className="product-proof__phone-field">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <span className="product-proof__phone-cta">Demander une table</span>
            <p className="product-proof__phone-note">
              La maison confirme avant préparation.
            </p>
          </div>
        </div>

        <aside className="product-proof__brand" data-reveal aria-hidden="true">
          <span className="product-proof__brand-mark">LP</span>
          <span className="product-proof__brand-copy">
            <span className="product-proof__brand-name">Le Palmier</span>
            <span className="product-proof__brand-type">Instrument Serif · DM Sans</span>
          </span>
          <span className="product-proof__swatches">
            {swatches.map((color) => (
              <i key={color} style={{ background: color }} />
            ))}
          </span>
        </aside>
      </div>

      <div className="product-proof__meta">
        <ul className="product-proof__legend" aria-hidden="true">
          {legend.map(([index, label]) => (
            <li key={index}>
              <span>{index}</span>
              {label}
            </li>
          ))}
        </ul>
        <p className="product-proof__caption">
          Aperçu d’interface · données illustratives, aucune réservation n’est transmise.
        </p>
      </div>
    </section>
  );
}
