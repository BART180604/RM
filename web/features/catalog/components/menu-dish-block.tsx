import Link from "next/link";
import type { CatalogItem } from "../types/catalog.types";
import { availabilityLabel, availabilityTone, formatPrepMinutes } from "../services/menu-rules";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon } from "@/shared/components/icons";
import { StatusBadge } from "@/shared/components/ui";
import { MenuThumb } from "./menu-thumb";

export type MenuDishVariant = "feature" | "left" | "right";

export function MenuDishBlock({
  item,
  variant,
  index,
}: {
  item: CatalogItem;
  variant: MenuDishVariant;
  index: number;
}) {
  const hasImage = Boolean(item.imagePath || item.galleryImagePaths?.[0]);
  const photoCount = [item.imagePath, ...(item.galleryImagePaths ?? [])].filter(
    (path) => path.trim().length > 0,
  ).length;
  const featured = variant === "feature";

  return (
    <article className={`menu-dish menu-dish--${variant}`}>
      <figure className="menu-dish__figure">
        <Link
          href={`/menu/${item.id}`}
          aria-label={`Voir la fiche de ${item.name}`}
          className="menu-dish__media group"
        >
          <MenuThumb
            item={item}
            className="absolute inset-0 h-full w-full border-0 transition-transform duration-700 ease-editorial group-hover:scale-[1.035]"
          />

          <span className="menu-dish__badges">
            <StatusBadge tone={availabilityTone(item.availability)}>
              {availabilityLabel(item.availability)}
            </StatusBadge>
            <StatusBadge tone="lavender">
              {item.origin === "demo" ? "Exemple" : "Local · cet appareil"}
            </StatusBadge>
          </span>
          <span className="menu-dish__frame" aria-hidden="true" />
        </Link>
        <figcaption className="menu-dish__caption">
          <span>{hasImage ? "Photographie" : "Visuel de remplacement"}</span>
          <span aria-hidden="true" className="menu-dish__caption-rule" />
          <span>
            {photoCount === 0 ? "aucune photo" : `${photoCount} vue${photoCount === 1 ? "" : "s"}`}
          </span>
        </figcaption>
      </figure>

      <div className="menu-dish__body">
        <p className="menu-dish__index" aria-hidden="true">
          N° {String(index).padStart(2, "0")}
        </p>
        <h3 className="menu-dish__title">
          <Link href={`/menu/${item.id}`}>{item.name}</Link>
        </h3>
        <p className="menu-dish__description">{item.description}</p>

        <dl className="menu-dish__meta">
          <div>
            <dt className="sr-only">Prix</dt>
            <dd className="menu-dish__price">{formatXofAmount(item.unitPriceCents, item.currency)}</dd>
          </div>
          <div>
            <dt className="sr-only">Préparation</dt>
            <dd>{formatPrepMinutes(item.prepMinutes)}</dd>
          </div>
          {item.optionGroups.length > 0 ? (
            <div>
              <dt className="sr-only">Personnalisations</dt>
              <dd>
                {item.optionGroups.length} option{item.optionGroups.length > 1 ? "s" : ""}
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="sr-only">Photos disponibles</dt>
            <dd>
              {photoCount} vue{photoCount === 1 ? "" : "s"}
            </dd>
          </div>
        </dl>

        {item.availability === "INDISPONIBLE" && item.availabilityReason ? (
          <p className="menu-dish__reason">{item.availabilityReason}</p>
        ) : null}
        <Link href={`/menu/${item.id}`} className="menu-dish__link">
          {featured ? "Découvrir ce plat" : "Voir la fiche"}
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
