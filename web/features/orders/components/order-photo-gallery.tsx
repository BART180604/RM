"use client";

import Image from "next/image";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import type { OrderPhoto } from "../services/order-presentation";

const maxVisiblePhotos = 4;

export function OrderPhotoGallery({
  photos,
  mode,
}: {
  photos: OrderPhoto[];
  mode: "compact" | "interactive";
}) {
  const [displayOrder, setDisplayOrder] = useState(() => photos.map((_, index) => index));
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const visibleOrder = displayOrder.slice(0, maxVisiblePhotos);
  const hiddenCount = Math.max(0, photos.length - visibleOrder.length);
  const activeIndex = displayOrder[0] ?? 0;
  const activePhoto = photos[activeIndex];
  const isCompact = mode === "compact";

  function swapWithActive(index: number) {
    setDisplayOrder((current) => {
      const activeSlot = current.indexOf(index);
      if (activeSlot <= 0) return current;
      const next = [...current];
      [next[0], next[activeSlot]] = [next[activeSlot]!, next[0]!];
      return next;
    });
  }

  function move(direction: -1 | 1) {
    if (photos.length < 2) return;
    setDisplayOrder((current) => {
      const previousActive = current[0] ?? 0;
      const nextActive = (previousActive + direction + photos.length) % photos.length;
      return [
        nextActive,
        previousActive,
        ...current.filter((index) => index !== nextActive && index !== previousActive),
      ];
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (mode !== "interactive" || photos.length < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  }

  function photoStyle(slot: number, visibleCount: number, isMain: boolean): CSSProperties {
    if (isMain || visibleCount === 1) {
      return {
        left: "50%",
        top: "50%",
        width: isCompact ? "68%" : "64%",
      };
    }
    const angle = -90 + (360 * (slot - 1)) / (visibleCount - 1);
    const radius = isCompact ? 38 : 39;
    return {
      left: `${50 + Math.cos((angle * Math.PI) / 180) * radius}%`,
      top: `${50 + Math.sin((angle * Math.PI) / 180) * radius}%`,
      width: isCompact ? "40%" : "27%",
    };
  }

  function renderPhoto(index: number, slot: number, visibleCount: number) {
    const photo = photos[index];
    if (!photo) return null;
    const isMain = slot === 0;
    const style = photoStyle(slot, visibleCount, isMain);
    const imageFailed = failedImages.has(photo.key);
    const content = photo.imagePath && !imageFailed ? (
      <Image
        src={photo.imagePath}
        alt={mode === "interactive" ? `Photo ${index + 1} sur ${photos.length} · ${photo.name}` : ""}
        fill
        loading={isMain ? "eager" : "lazy"}
        unoptimized
        sizes={isCompact ? "5rem" : "(max-width: 1279px) 80vw, 30vw"}
        className="order-photo-gallery__image"
        onError={() =>
          setFailedImages((current) => {
            const next = new Set(current);
            next.add(photo.key);
            return next;
          })
        }
      />
    ) : (
      <span className="order-photo-gallery__fallback" aria-hidden="true">
        {photo.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((word) => word[0]?.toLocaleUpperCase("fr-FR") ?? "")
          .join("")}
        {!isCompact ? <small>Photo à ajouter</small> : null}
      </span>
    );

    if (isCompact) {
      return (
        <span
          key={photo.key}
          className={`order-photo-gallery__circle order-photo-gallery__circle--compact ${
            isMain ? "order-photo-gallery__circle--main" : ""
          }`}
          style={style}
          aria-hidden="true"
        >
          {content}
        </span>
      );
    }

    return (
      <button
        key={photo.key}
        type="button"
        className={`order-photo-gallery__circle ${
          isMain ? "order-photo-gallery__circle--main" : "order-photo-gallery__circle--secondary"
        }`}
        style={style}
        onClick={() => swapWithActive(index)}
        aria-label={
          isMain
            ? `Photo principale : photo ${index + 1} sur ${photos.length}, ${photo.name}`
            : `Afficher la photo ${index + 1} sur ${photos.length}, ${photo.name}, en photo principale`
        }
        aria-pressed={isMain}
      >
        {content}
      </button>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="order-photo-gallery order-photo-gallery--empty">
        <div className="order-photo-gallery__stage">
          <span className="order-photo-gallery__fallback" aria-hidden="true">
            <span>—</span>
            <small>Aucune photo</small>
          </span>
        </div>
      </div>
    );
  }

  if (isCompact) {
    return (
      <div
        className="order-photo-gallery order-photo-gallery--compact"
        role="img"
        aria-label={`${photos.map((photo) => photo.name).join(", ")}${hiddenCount > 0 ? ` et ${hiddenCount} autre${hiddenCount > 1 ? "s" : ""}` : ""}`}
      >
        <div className="order-photo-gallery__stage">
          {visibleOrder.map((index, slot) => renderPhoto(index, slot, visibleOrder.length))}
          {hiddenCount > 0 ? <span className="order-photo-gallery__more">+{hiddenCount}</span> : null}
        </div>
      </div>
    );
  }

  if (photos.length === 1) {
    return (
      <div className="order-photo-gallery order-photo-gallery--single">
        <div className="order-photo-gallery__stage">
          {renderPhoto(0, 0, 1)}
        </div>
        <p className="order-photo-gallery__caption">{activePhoto?.name}</p>
      </div>
    );
  }

  return (
    <section
      className="order-photo-gallery order-photo-gallery--interactive"
      aria-label="Galerie des plats commandés"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="order-photo-gallery__stage">
        {visibleOrder.map((index, slot) => renderPhoto(index, slot, visibleOrder.length))}
        {hiddenCount > 0 ? (
          <span className="order-photo-gallery__more" aria-label={`${hiddenCount} autres photos`}>
            +{hiddenCount}
          </span>
        ) : null}
      </div>
      <p className="order-photo-gallery__caption" aria-live="polite">
        {activePhoto?.name}
        {hiddenCount > 0 ? ` · ${hiddenCount} autre${hiddenCount > 1 ? "s" : ""}` : ""}
      </p>
      <div className="order-photo-gallery__controls">
        <button type="button" onClick={() => move(-1)} aria-label="Photo précédente">
          <GalleryArrow direction="left" />
        </button>
        <span aria-live="polite">
          {String(activeIndex + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => move(1)} aria-label="Photo suivante">
          <GalleryArrow direction="right" />
        </button>
      </div>
    </section>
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
