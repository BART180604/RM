"use client";

import Image from "next/image";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { useResolvedMenuImage } from "@/shared/hooks/use-resolved-menu-image";

type DishGalleryProps = {
  dishName: string;
  imagePaths: string[];
  isDemo?: boolean;
};

/**
 * Galerie circulaire : l'ordre des images décide des places.
 * La première occupe le centre, les suivantes se répartissent sur l'anneau.
 * Choisir une secondaire l'échange avec la principale ; les autres ne bougent pas.
 */
export function DishGallery({ dishName, imagePaths, isDemo = false }: DishGalleryProps) {
  const images = [...new Set(imagePaths.map((path) => path.trim()).filter(Boolean))];
  const [order, setOrder] = useState<string[]>(() => images);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const mainPath = order[0];
  const ringCount = Math.max(order.length - 1, 0);

  function select(path: string) {
    setOrder((current) => {
      const index = current.indexOf(path);
      if (index <= 0) return current;
      const next = [...current];
      [next[0], next[index]] = [next[index], next[0]];
      return next;
    });
  }

  function move(direction: -1 | 1) {
    setOrder((current) => {
      if (current.length < 2) return current;
      const next = [...current];
      const other = direction === 1 ? 1 : current.length - 1;
      [next[0], next[other]] = [next[other], next[0]];
      return next;
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (order.length < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  }

  if (images.length === 0) {
    return (
      <div className="dish-gallery dish-gallery--empty">
        <div className="dish-gallery__stage" aria-label={`Aucune photo renseignée pour ${dishName}`}>
          <div className="dish-gallery__main dish-gallery__main--empty">
            <PhotoFallback dishName={dishName} />
          </div>
        </div>
        <p className="dish-gallery__caption">Aucune photo renseignée pour ce plat.</p>
      </div>
    );
  }

  if (images.length === 1) {
    return (
      <div className="dish-gallery">
        <div className="dish-gallery__stage dish-gallery__stage--single">
          <div className="dish-gallery__main dish-gallery__main--static">
            {failedImages.has(images[0]) ? (
              <PhotoFallback dishName={dishName} label="Photo indisponible." />
            ) : (
              <GalleryPhoto
                path={images[0]}
                dishName={dishName}
                index={0}
                isDemo={isDemo}
                main
                onError={() =>
                  setFailedImages((current) => {
                    const next = new Set(current);
                    next.add(images[0]);
                    return next;
                  })
                }
              />
            )}
          </div>
        </div>
        <p className="dish-gallery__caption">
          {isDemo ? "Photographie d'exemple" : "Photographie du plat"}
        </p>
      </div>
    );
  }

  return (
    <section
      className="dish-gallery"
      aria-label={`Galerie photo de ${dishName}, ${images.length} vues`}
      onKeyDown={handleKeyDown}
    >
      <div className="dish-gallery__stage">
        <span className="dish-gallery__orbit" aria-hidden="true" />
        {images.map((path, index) => {
          const slot = order.indexOf(path);
          const isActive = slot === 0;
          const angle =
            ringCount <= 1 ? 0 : -90 + (360 * (slot - 1)) / ringCount;
          const position: CSSProperties = isActive
            ? { left: "50%", top: "50%" }
            : {
                left: `${50 + Math.cos((angle * Math.PI) / 180) * 41}%`,
                top: `${50 + Math.sin((angle * Math.PI) / 180) * 38}%`,
              };

          return (
            <button
              key={path}
              type="button"
              className={isActive ? "dish-gallery__main" : "dish-gallery__thumbnail"}
              style={position}
              onClick={() => select(path)}
              aria-label={
                isActive
                  ? `Photo principale, ${index + 1} sur ${images.length}`
                  : `Afficher la photo ${index + 1} de ${dishName}`
              }
              aria-pressed={isActive}
            >
              {failedImages.has(path) ? (
                <PhotoFallback dishName={dishName} label="Photo indisponible." />
              ) : (
                <GalleryPhoto
                  path={path}
                  dishName={dishName}
                  index={index}
                  isDemo={isDemo}
                  main={isActive}
                  onError={() =>
                    setFailedImages((current) => {
                      const next = new Set(current);
                      next.add(path);
                      return next;
                    })
                  }
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="dish-gallery__controls">
        <button type="button" onClick={() => move(-1)} aria-label="Photo précédente">
          <GalleryArrow direction="left" />
        </button>
        <span aria-live="polite" className="dish-gallery__counter">
          <strong>{String(images.indexOf(mainPath) + 1).padStart(2, "0")}</strong>
          <span aria-hidden="true"> / </span>
          <span className="sr-only">sur</span>
          {String(images.length).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => move(1)} aria-label="Photo suivante">
          <GalleryArrow direction="right" />
        </button>
      </div>
      <p className="dish-gallery__caption">
        {isDemo ? "Photographies d'exemple" : "Photographies du plat"} · flèches ou pastilles pour changer de vue
      </p>
    </section>
  );
}

function GalleryPhoto({
  path,
  dishName,
  index,
  isDemo,
  main,
  onError,
}: {
  path: string;
  dishName: string;
  index: number;
  isDemo: boolean;
  main: boolean;
  onError: () => void;
}) {
  const { src, error } = useResolvedMenuImage(path);
  if (error) {
    return <PhotoFallback dishName={dishName} label="Photo indisponible sur cet appareil." />;
  }
  if (!src) {
    return <span className="dish-gallery__loading" aria-label="Chargement de la photo" />;
  }
  return (
    <Image
      src={src}
      alt={`${isDemo ? "Photographie d'exemple" : dishName} — photo ${index + 1}`}
      fill
      preload={main}
      unoptimized
      sizes={main ? "(max-width: 1024px) 70vw, 35vw" : "120px"}
      className="dish-gallery__image"
      onError={onError}
    />
  );
}

function PhotoFallback({
  dishName,
  label = "Photo à ajouter",
}: {
  dishName: string;
  label?: string;
}) {
  const initials = dishName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");

  return (
    <span className="dish-gallery__fallback" aria-hidden="true">
      <span>{initials}</span>
      <small>{label}</small>
    </span>
  );
}

function GalleryArrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {direction === "left" ? <path d="M19 12H5m7 7-7-7 7-7" /> : <path d="M5 12h14m-7-7 7 7-7 7" />}
    </svg>
  );
}
