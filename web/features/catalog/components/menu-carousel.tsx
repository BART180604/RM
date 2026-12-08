"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRightIcon, StarIcon } from "@/shared/components/icons";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { availabilityLabel, formatPrepMinutes } from "../services/menu-rules";
import { stageSlots } from "../services/menu-stage";
import type { CatalogCategory, CatalogItem } from "../types/catalog.types";
import { MenuThumb } from "./menu-thumb";

export function MenuCarousel({
  items,
  categories,
  curated,
}: {
  items: readonly CatalogItem[];
  categories: readonly CatalogCategory[];
  curated: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStart = useRef<number | null>(null);

  if (items.length === 0) {
    return (
      <section className="menu-vitrine-carousel menu-vitrine-carousel--empty" aria-label="Plats à la une">
        <p className="menu-vitrine-carousel__empty-title">Aucune spécialité à montrer.</p>
        <p className="menu-vitrine-carousel__empty-text">
          Ajoutez une photo à un plat pour l&apos;installer au centre de la vitrine.
        </p>
        <Link href="/menu/nouveau" className="menu-vitrine-carousel__link">
          Ajouter un plat
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </section>
    );
  }

  const currentIndex = Math.min(index, items.length - 1);
  const current = items[currentIndex];
  const slots = stageSlots(items.length, currentIndex);
  const previous = slots.previous === null ? null : items[slots.previous];
  const next = slots.next === null ? null : items[slots.next];
  const category = categories.find((entry) => entry.id === current.categoryId);
  const showDots = items.length <= 8;

  function move(delta: 1 | -1): void {
    setDirection(delta);
    setIndex((value) => (value + delta + items.length) % items.length);
  }

  return (
    <section
      className="menu-vitrine-carousel"
      aria-roledescription="carrousel"
      aria-label="Plats à la une"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
      }}
    >
      <p className="sr-only" aria-live="polite">
        {current.name}, {currentIndex + 1} sur {items.length}
      </p>

      <p className="menu-vitrine-carousel__kicker">
        <StarIcon className="h-3 w-3" />
        À la une
      </p>

      <div
        className="menu-vitrine-carousel__stage"
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (start === null) {
            return;
          }
          const delta = (event.changedTouches[0]?.clientX ?? start) - start;
          if (Math.abs(delta) > 40) {
            move(delta < 0 ? 1 : -1);
          }
        }}
      >
        {previous ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => move(-1)}
            className="menu-vitrine-carousel__peek menu-vitrine-carousel__peek--left"
          >
            <MenuThumb item={previous} className="h-full w-full rounded-none border-0" />
          </button>
        ) : null}
        {next ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => move(1)}
            className="menu-vitrine-carousel__peek menu-vitrine-carousel__peek--right"
          >
            <MenuThumb item={next} className="h-full w-full rounded-none border-0" />
          </button>
        ) : null}

        <div
          key={current.id}
          className={`menu-vitrine-carousel__center ${
            direction === 1 ? "menu-vitrine-swap--next" : "menu-vitrine-swap--prev"
          }`}
        >
          <div className="menu-vitrine-carousel__plate">
            <MenuThumb
              item={current}
              className="absolute inset-0 h-full w-full rounded-[1.4rem] border-0"
            />
          </div>

          <div className="menu-vitrine-carousel__info">
            <p className="menu-vitrine-carousel__badge">{category?.name ?? "La carte"}</p>
            <h2 className="menu-vitrine-carousel__title">{current.name}</h2>
            <p className="menu-vitrine-carousel__text">{current.description}</p>
            <div className="menu-vitrine-carousel__meta">
              <span className="menu-vitrine-carousel__price">
                {formatXofAmount(current.unitPriceCents, current.currency)}
              </span>
              <span className="menu-vitrine-carousel__prep">
                {formatPrepMinutes(current.prepMinutes)}
              </span>
            </div>
            <p className="menu-vitrine-carousel__availability">
              <span
                className={`menu-vitrine-dot ${
                  current.availability === "DISPONIBLE" ? "is-on" : "is-off"
                }`}
                aria-hidden="true"
              />
              {availabilityLabel(current.availability)}
            </p>
            <Link href={`/menu/${current.id}`} className="menu-vitrine-carousel__link">
              Découvrir
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="menu-vitrine-carousel__arrows">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Plat précédent"
            className="menu-vitrine-carousel__arrow"
          >
            <ArrowRightIcon className="h-5 w-5 rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Plat suivant"
            className="menu-vitrine-carousel__arrow"
          >
            <ArrowRightIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {showDots ? (
        <div className="menu-vitrine-carousel__dots" role="group" aria-label="Choisir un plat">
          {items.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDirection(itemIndex > currentIndex ? 1 : -1);
                setIndex(itemIndex);
              }}
              aria-label={`${item.name} (${itemIndex + 1} sur ${items.length})`}
              aria-current={itemIndex === currentIndex ? "true" : undefined}
              className={`menu-vitrine-carousel__dot ${
                itemIndex === currentIndex ? "is-active" : ""
              }`}
            />
          ))}
        </div>
      ) : (
        <p className="menu-vitrine-carousel__counter">
          {currentIndex + 1} / {items.length}
        </p>
      )}

      <p className="menu-vitrine-carousel__hint">
        {curated
          ? "Vitrine composée par l'exploitant."
          : "Sélection automatique : épinglez une spécialité depuis la carte pour composer la vitrine."}
      </p>
    </section>
  );
}
