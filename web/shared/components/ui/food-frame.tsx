import Image from "next/image";
import type { ReactNode } from "react";

type FoodFrameProps = {
  src: string;
  alt?: string;
  sizes: string;
  shape?: "panel" | "arch" | "portrait" | "blend";
  preload?: boolean;
  quality?: 75 | 90;
  onDark?: boolean;
  className?: string;
  caption?: ReactNode;
};

const shapeClass: Record<NonNullable<FoodFrameProps["shape"]>, string> = {
  panel: "",
  arch: "food-frame--arch",
  portrait: "food-frame--portrait",
  blend: "food-frame--blend",
};

export function FoodFrame({
  src,
  alt = "",
  sizes,
  shape = "panel",
  preload = false,
  quality = 75,
  onDark = false,
  className = "",
  caption,
}: FoodFrameProps) {
  return (
    <figure className={`food-frame ${shapeClass[shape]} ${onDark ? "food-frame--on-dark" : ""} ${className}`}>
      <div className="food-frame__viewport">
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          quality={quality}
          className="food-frame__image"
        />
        <span className="food-frame__scrim" aria-hidden="true" />
        {caption ? <figcaption className="food-frame__caption">{caption}</figcaption> : null}
      </div>
    </figure>
  );
}
