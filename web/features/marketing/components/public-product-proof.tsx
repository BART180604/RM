"use client";

import Image from "next/image";
import { useRevealOnScroll } from "../hooks/use-reveal-on-scroll";

const dishes = [
  { name: "Poulet braisé", price: "2 500 F", image: "/images/chicken-braise-demo-plate.jpg" },
  { name: "Salade du jardin", price: "1 800 F", image: "/images/menu-salade-demo.jpg" },
];

const phoneFields = [
  ["Date", "20 déc."],
  ["Heure", "19:30"],
  ["Couverts", "2"],
];

/** Preuve produit : le site, la carte et la réservation sur un même écran. */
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

      <div className="product-proof__stage" data-reveal>
        <div className="product-proof__browser">
          <div className="product-proof__bar">
            <span className="product-proof__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="product-proof__url">le-palmier.mijora.app</span>
            <span className="stamp text-forest-text">Aperçu</span>
          </div>

          <div className="product-proof__screen">
            <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
              <p className="font-display text-xl text-ink">Le Palmier</p>
              <nav className="hidden gap-3 text-[0.65rem] font-semibold text-ink-soft sm:flex">
                <span>La maison</span>
                <span>La carte</span>
                <span>Réserver</span>
              </nav>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-[1.1fr_0.9fr] sm:items-center">
              <div>
                <p className="font-display text-3xl leading-[1.02] text-ink sm:text-4xl">
                  Une cuisine de saison,
                  <br />
                  <em className="italic text-brand">servie sans détour.</em>
                </p>
                <p className="mt-2 max-w-xs text-xs leading-5 text-ink-soft">
                  Le service, la carte et les réservations au même endroit.
                </p>
                <span className="mt-3 inline-flex rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white">
                  Voir la carte
                </span>
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                <Image
                  src="/images/chicken-braise-demo-plate.jpg"
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 40vw, 18vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {dishes.map((dish) => (
                <div
                  key={dish.name}
                  className="rounded-xl border border-border/60 bg-surface p-2"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
                    <Image
                      src={dish.image}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 30vw, 12vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="truncate text-[0.7rem] font-semibold text-ink">{dish.name}</p>
                    <p className="shrink-0 text-[0.65rem] text-ink-soft tabular-nums">
                      {dish.price}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-forest px-3 py-2.5 text-white">
              <p className="text-[0.7rem] font-semibold">Réserver une table</p>
              <span className="rounded-full bg-sun-soft px-3 py-1 text-[0.65rem] font-semibold text-forest-strong-text">
                Ce soir · 19:30
              </span>
            </div>
          </div>
        </div>

        <div className="product-proof__phone" aria-hidden="true">
          <span className="product-proof__phone-notch" />
          <div className="product-proof__phone-screen">
            <p className="text-[0.55rem] font-semibold text-ink-soft">Le Palmier</p>
            <p className="mt-1 font-display text-lg leading-tight text-ink">
              Réserver une table
            </p>
            <div className="mt-2 grid gap-1.5">
              {phoneFields.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-lg border border-border/70 bg-surface px-2 py-1.5 text-[0.6rem]"
                >
                  <span className="text-ink-soft">{label}</span>
                  <span className="font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>
            <span className="mt-2 flex justify-center rounded-full bg-brand px-2 py-1.5 text-[0.6rem] font-semibold text-white">
              Demander une table
            </span>
            <p className="mt-1.5 text-center text-[0.52rem] leading-4 text-ink-soft">
              La maison confirme avant préparation.
            </p>
          </div>
        </div>
      </div>

      <p className="product-proof__caption">
        Aperçu d’interface · données illustratives, aucune réservation n’est transmise depuis
        cette image.
      </p>
    </section>
  );
}
