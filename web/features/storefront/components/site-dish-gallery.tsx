"use client";

import { useState } from "react";
import { VelocityTilt } from "@/shared/components/ui/velocity-tilt";
import { SiteImage } from "./site-image";

/** Galerie du plat public : image principale et vignettes interchangeables. */
export function SiteDishGallery({
  images,
  name,
  monogram,
}: {
  images: readonly string[];
  name: string;
  monogram: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0] ?? null;

  return (
    <div className="site-dish-gallery">
      <VelocityTilt>
        <SiteImage
          path={current}
          alt={`Photo de ${name}`}
          monogram={monogram}
          className="site-dish-gallery__main motion-unfold"
        />
      </VelocityTilt>
      {images.length > 1 ? (
        <div className="site-dish-gallery__thumbs" role="group" aria-label={`Photos de ${name}`}>
          {images.map((path, index) => (
            <button
              key={`${path}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-pressed={index === active}
              aria-label={`Photo ${index + 1} sur ${images.length}`}
              className={`site-dish-gallery__thumb ${index === active ? "is-active" : ""}`}
            >
              <SiteImage path={path} alt="" monogram={monogram} className="h-full w-full" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
