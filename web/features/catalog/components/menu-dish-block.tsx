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
      <Link
        href={`/menu/${item.id}`}
        aria-label={`Voir la fiche de ${item.name}`}
        className="menu-dish__media group"
      >
        {hasImage ? (
          <MenuThumb
            item={item}
            className="absolute inset-0 h-full w-full border-0 transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-inset text-ink-soft"
          >
            <span className="flex aspect-square h-[46%] items-center justify-center rounded-full border border-ink/10 bg-surface font-display text-4xl text-forest">
              {item.name.slice(0, 1).toLocaleUpperCase("fr-FR")}
            </span>
            <span className="text-[0.62rem] uppercase tracking-[0.14em]">Photo à renseigner</span>
          </span>
        )}

        <span className="absolute left-3 top-3 flex flex-wrap gap-2">
          <StatusBadge tone={availabilityTone(item.availability)}>
            {availabilityLabel(item.availability)}
          </StatusBadge>
        </span>
        {photoCount > 1 ? (
          <span className="absolute bottom-3 right-3 rounded-full bg-forest/90 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-white">
            {photoCount} vues
          </span>
        ) : null}
      </Link>

      <div className="menu-dish__body">
        <p className="menu-dish__index" aria-hidden="true">
          {String(index).padStart(2, "0")}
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
