"use client";

import Image from "next/image";
import { useState, type CSSProperties, type KeyboardEvent } from "react";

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

  function imageContent(path: string, index: number, main = false) {
    if (failedImages.has(path)) {
      return <PhotoFallback dishName={dishName} />;
    }
    return (
      <Image
        src={path}
        alt={`${isDemo ? "Visuel de démonstration" : dishName} — photo ${index + 1}`}
        fill
        preload={main}
        unoptimized
        sizes={main ? "(max-width: 1024px) 70vw, 35vw" : "120px"}
        className="dish-gallery__image"
        onError={() =>
          setFailedImages((current) => {
            const next = new Set(current);
            next.add(path);
            return next;
          })
        }
      />
    );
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
            {imageContent(images[0], 0, true)}
          </div>
        </div>
        <p className="dish-gallery__caption">
          {isDemo ? "Visuel de démonstration · à remplacer" : "Photographie du plat"}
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
              {imageContent(path, index, isActive)}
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
          {isDemo ? "Visuel de démonstration · à remplacer" : "Photographie du plat"}
        </p>
      )}
    </section>
  );
}

function PhotoFallback({ dishName }: { dishName: string }) {
  const initials = dishName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");

  return (
    <span className="dish-gallery__fallback" aria-hidden="true">
      <span>{initials}</span>
      <small>Photo à ajouter</small>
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
