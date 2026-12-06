"use client";

import Image from "next/image";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { useResolvedMenuImage } from "../hooks/use-resolved-menu-image";

type DishGalleryProps = {
  dishName: string;
  imagePaths: string[];
  isDemo?: boolean;
};

export function DishGallery({ dishName, imagePaths, isDemo = false }: DishGalleryProps) {
  const images = [...new Set(imagePaths.map((path) => path.trim()).filter(Boolean))];
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  function move(direction: -1 | 1) {
    setActiveIndex((current) => (current + direction + images.length) % images.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (images.length < 2) return;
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
      aria-label={`Galerie photo de ${dishName}`}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div className="dish-gallery__stage">
        {images.map((path, index) => {
          const isActive = index === activeIndex;
          const slot = index === 0 ? activeIndex - 1 : index - 1;
          const angle = -90 + (360 * slot) / (images.length - 1);
          const position: CSSProperties = {
            left: isActive ? "50%" : `${50 + Math.cos((angle * Math.PI) / 180) * 41}%`,
            top: isActive ? "50%" : `${50 + Math.sin((angle * Math.PI) / 180) * 41}%`,
          };

          return (
            <button
              key={path}
              type="button"
              className={isActive ? "dish-gallery__main" : "dish-gallery__thumbnail"}
              style={position}
              onClick={() => setActiveIndex(index)}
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

      {images.length > 1 ? (
        <div className="dish-gallery__controls">
          <button type="button" onClick={() => move(-1)} aria-label="Photo précédente">
            <GalleryArrow direction="left" />
          </button>
          <span aria-live="polite">
            {String(activeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
          </span>
          <button type="button" onClick={() => move(1)} aria-label="Photo suivante">
            <GalleryArrow direction="right" />
          </button>
        </div>
      ) : (
        <p className="dish-gallery__caption">
          {isDemo ? "Photographie d'exemple" : "Photographie du plat"}
        </p>
      )}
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
