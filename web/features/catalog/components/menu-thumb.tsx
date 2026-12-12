"use client";

import { useEffect, useState } from "react";
import type { CatalogItem } from "../types/catalog.types";
import { useResolvedMenuImage } from "@/shared/hooks/use-resolved-menu-image";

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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!src) {
      return;
    }

    const image = new Image();
    image.onload = () => setFailedSrc(null);
    image.onerror = () => setFailedSrc(src);
    image.src = src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  const visibleSrc = src && failedSrc !== src ? src : "";

  return (
    <span
      role="img"
      aria-label={
        visibleSrc
          ? `Photo de ${item.name}`
          : error || failedSrc === src
            ? `Visuel de remplacement pour ${item.name} : photo indisponible sur cet appareil`
            : `Visuel de remplacement pour ${item.name}`
      }
      className={`menu-thumb ${visibleSrc ? "menu-thumb--photo" : "menu-thumb--placeholder"} shrink-0 border border-ink/15 ${className}`}
      style={visibleSrc ? { backgroundImage: `url(${visibleSrc})` } : undefined}
    >
      {!visibleSrc ? <span className="menu-thumb__monogram" aria-hidden="true">{initials(item.name)}</span> : null}
    </span>
  );
}
