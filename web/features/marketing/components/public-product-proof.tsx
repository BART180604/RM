"use client";

import Image from "next/image";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

const menuRows = [
  { name: "Poulet braisé", detail: "Attiéké, sauce maison", price: "2 500 F" },
  { name: "Salade du jardin", detail: "Herbes fraîches, citron", price: "1 800 F" },
  { name: "Poisson grillé", detail: "Riz parfumé, légumes", price: "3 200 F" },
];

const swatches = [
  "var(--forest)",
  "var(--brand)",
  "var(--sun-soft)",
  "var(--canvas)",
];

const bookingFields = [
  { label: "Date", value: "20 déc.", active: false },
  { label: "Heure", value: "19:30", active: true },
  { label: "Couverts", value: "2", active: false },
];

/**
 * Une page de marque tenue par un seul titre. Le téléphone est traité
 * comme un objet physique posé sur la photo, pas comme une vignette
 * dessinée. Aucune capture réelle n'est simulée.
 */
export function PublicProductProof() {
  const ref = useRevealOnScroll<HTMLElement>();

  return (
    <section ref={ref} id="identite" className="product-proof" aria-labelledby="product-proof-title">
      <div className="product-proof__head">
        <h2 id="product-proof-title" className="product-proof__title" data-reveal>
          Votre site. Votre carte.
          <br />
          <em>Vos réservations.</em>
        </h2>
        <p className="product-proof__intro" data-reveal>
          Une seule identité, du grand écran au téléphone du client.
        </p>
      </div>

      <div className="product-proof__spread">
        <span className="product-proof__folio" aria-hidden="true">
          03
        </span>

        <div className="product-proof__editorial" data-reveal>
          <p className="product-proof__site-title">
            Une cuisine de saison,
            <br />
            <em>servie sans détour.</em>
          </p>
          <p className="product-proof__site-note">
            La carte, le service et les réservations au même endroit.
          </p>
          <span className="product-proof__site-link">Voir la carte</span>

          <div className="product-proof__identity" data-reveal aria-hidden="true">
            <span className="product-proof__identity-mark">LP</span>
            <span className="product-proof__identity-name">Le Palmier</span>
            <span className="product-proof__swatches">
              {swatches.map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </span>
          </div>
        </div>

        <figure className="product-proof__plate" data-reveal="clip">
          <span className="product-proof__plate-image">
            <Image
              src="/images/chicken-braise-demo-plate.jpg"
              alt=""
              fill
              sizes="(max-width: 900px) 90vw, 30rem"
              className="object-cover"
            />
          </span>
        </figure>

        <div className="product-proof__menu" data-reveal>
          <p className="product-proof__menu-title">
            La carte <em>du soir</em>
          </p>
          <ul className="product-proof__menu-list">
            {menuRows.map((row) => (
              <li key={row.name} className="product-proof__menu-row">
                <span className="product-proof__menu-label">
                  <strong>{row.name}</strong>
                  <span>{row.detail}</span>
                </span>
                <span className="product-proof__menu-price">{row.price}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="product-proof__device" data-reveal="drift" aria-hidden="true">
          <div className="product-proof__phone">
            <span className="product-proof__phone-button product-proof__phone-button--volume" />
            <span className="product-proof__phone-button product-proof__phone-button--power" />
            <div className="product-proof__phone-glass">
              <span className="product-proof__phone-island" />
              <div className="product-proof__phone-status">
                <span>19:24</span>
                <span className="product-proof__phone-signal">
                  <i />
                  <i />
                  <i />
                  <b />
                </span>
              </div>
              <div className="product-proof__phone-screen">
                <p className="product-proof__device-status">
                  <span>Réservation</span>
                  <i aria-hidden="true" />
                </p>
                <p className="product-proof__device-title">Une table, en deux gestes.</p>
                <div className="product-proof__device-fields">
                  {bookingFields.map((field) => (
                    <div
                      key={field.label}
                      className={`product-proof__device-field ${
                        field.active ? "product-proof__device-field--active" : ""
                      }`}
                    >
                      <span>{field.label}</span>
                      <strong>{field.value}</strong>
                    </div>
                  ))}
                </div>
                <span className="product-proof__device-cta">Demander une table</span>
                <p className="product-proof__device-note">
                  La maison confirme avant préparation.
                </p>
              </div>
              <span className="product-proof__phone-home" />
            </div>
          </div>
          <p className="product-proof__device-url">le-palmier.mijora.app · aperçu</p>
        </div>
      </div>

      <p className="product-proof__caption" data-reveal>
        Données illustratives, aucune réservation n’est transmise.
      </p>
    </section>
  );
}
