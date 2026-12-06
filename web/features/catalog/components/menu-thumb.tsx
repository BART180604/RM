"use client";

import type { CatalogItem } from "../types/catalog.types";
import { useResolvedMenuImage } from "../hooks/use-resolved-menu-image";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");
}

export function MenuThumb({ item, className = "h-16 w-16" }: { item: CatalogItem; className?: string }) {
  const imagePath = item.imagePath || item.galleryImagePaths?.[0];
  const { src, error } = useResolvedMenuImage(imagePath ?? "");
  if (imagePath) {
    return (
      <span
        role="img"
        aria-label={error ? `Photo de ${item.name} indisponible sur cet appareil` : `Photo de ${item.name}`}
        className={`shrink-0 border border-ink/15 bg-inset bg-cover bg-center ${className}`}
        style={src ? { backgroundImage: `url(${src})` } : undefined}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center border border-ink/15 bg-inset font-display text-xl text-forest ${className}`}
    >
      {initials(item.name)}
    </span>
  );
}
