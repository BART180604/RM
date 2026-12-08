import Link from "next/link";
import { ArrowRightIcon, PencilIcon, StarIcon } from "@/shared/components/icons";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { availabilityLabel } from "../services/menu-rules";
import type { CatalogItem } from "../types/catalog.types";
import { MenuThumb } from "./menu-thumb";

export function MenuPlateCard({
  item,
  categoryName,
  index,
  featured,
  onToggleFeatured,
}: {
  item: CatalogItem;
  categoryName?: string;
  index: number;
  featured: boolean;
  onToggleFeatured: (id: string) => void;
}) {
  const optionCount = item.optionGroups.length;

  return (
    <article
      className="menu-vitrine-card"
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
    >
      <button
        type="button"
        onClick={() => onToggleFeatured(item.id)}
        aria-pressed={featured}
        aria-label={
          featured
            ? `Retirer ${item.name} de la une`
            : `Épingler ${item.name} à la une`
        }
        className={`menu-vitrine-card__star ${featured ? "is-featured" : ""}`}
      >
        <StarIcon className="h-4 w-4" />
      </button>

      <Link
        href={`/menu/${item.id}`}
        className="menu-vitrine-card__media"
        aria-label={`Voir la fiche de ${item.name}`}
      >
        <MenuThumb
          item={item}
          className="absolute inset-0 h-full w-full rounded-none border-0"
        />
        <span
          className={`menu-vitrine-card__badge ${
            item.availability === "DISPONIBLE" ? "is-on" : "is-off"
          }`}
        >
          <span
            className={`menu-vitrine-dot ${
              item.availability === "DISPONIBLE" ? "is-on" : "is-off"
            }`}
            aria-hidden="true"
          />
          {availabilityLabel(item.availability)}
        </span>
        {featured ? (
          <span className="menu-vitrine-card__featured">
            <StarIcon className="h-3 w-3" />
            À la une
          </span>
        ) : null}
      </Link>

      <div className="menu-vitrine-card__body">
        <p className="menu-vitrine-card__category">
          {categoryName ?? "La carte"}
          {optionCount > 0 ? ` · ${optionCount} option${optionCount > 1 ? "s" : ""}` : ""}
        </p>
        <h3 className="menu-vitrine-card__title">
          <Link href={`/menu/${item.id}`}>{item.name}</Link>
        </h3>
        <p className="menu-vitrine-card__text">{item.description}</p>

        <div className="menu-vitrine-card__footer">
          <span className="menu-vitrine-card__price">
            {formatXofAmount(item.unitPriceCents, item.currency)}
          </span>
          <span className="menu-vitrine-card__actions">
            <Link
              href={`/menu/${item.id}/modifier`}
              aria-label={`Modifier ${item.name}`}
              className="menu-vitrine-card__action"
            >
              <PencilIcon className="h-4 w-4" />
            </Link>
            <Link
              href={`/menu/${item.id}`}
              aria-label={`Ouvrir ${item.name}`}
              className="menu-vitrine-card__action menu-vitrine-card__action--primary"
            >
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </span>
        </div>
      </div>
    </article>
  );
}
