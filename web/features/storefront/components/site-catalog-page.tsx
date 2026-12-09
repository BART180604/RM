import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { formatMoney } from "../services/money";
import type { PublicCatalog, PublicCatalogItem } from "../types/catalog.types";
import { SiteImage } from "./site-image";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");
}

export function SiteAvailability({ available }: { available: boolean }) {
  return (
    <span className={`site-availability ${available ? "is-on" : "is-off"}`}>
      {available ? "Disponible" : "Indisponible"}
    </span>
  );
}

function DishCard({ item, slug }: { item: PublicCatalogItem; slug: string }) {
  const href = `/r/${slug}/menu/${item.id}`;
  return (
    <article className="site-catalog-card">
      <Link href={href} className="site-catalog-card__media" aria-label={`Voir ${item.name}`}>
        <SiteImage
          path={item.imagePath}
          alt={`Photo de ${item.name}`}
          monogram={initials(item.name)}
          className="site-catalog-card__image"
        />
        <span className="site-catalog-card__badge">
          <SiteAvailability available={item.available} />
        </span>
      </Link>
      <div className="site-catalog-card__body">
        <p className="site-catalog-card__category">{item.categoryName}</p>
        <h3 className="site-catalog-card__title">
          <Link href={href}>{item.name}</Link>
        </h3>
        <p className="site-catalog-card__text">{item.description}</p>
        <div className="site-catalog-card__footer">
          <span className="site-catalog-card__price">{formatMoney(item.price)}</span>
          <Link href={href} className="site-catalog-card__cta" aria-label={`Découvrir ${item.name}`}>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SiteCatalogPage({
  config,
  slug,
  catalog,
}: {
  config: SiteConfig;
  slug: string;
  catalog: PublicCatalog;
}) {
  return (
    <div className="site-catalog">
      <header className="site-catalog__head">
        <p className="site-catalog__eyebrow">La carte</p>
        <h1 className="site-catalog__title">{config.identity.name}</h1>
        <p className="site-catalog__count">
          {catalog.availableCount} plat{catalog.availableCount > 1 ? "s" : ""} disponible
          {catalog.availableCount > 1 ? "s" : ""} · {catalog.itemCount} au total
        </p>
      </header>

      {catalog.categories.length === 0 ? (
        <p className="site-catalog__empty">Aucun plat publié pour le moment.</p>
      ) : (
        <>
          <nav aria-label="Catégories de la carte" className="site-catalog__chips">
            {catalog.categories.map((category) => (
              <a key={category.id} href={`#categorie-${category.id}`}>
                {category.name}
                <span>{category.items.length}</span>
              </a>
            ))}
          </nav>

          {catalog.categories.map((category) => (
            <section
              key={category.id}
              id={`categorie-${category.id}`}
              className="site-catalog__section"
              aria-labelledby={`categorie-titre-${category.id}`}
            >
              <div className="site-catalog__section-head">
                <h2 id={`categorie-titre-${category.id}`}>{category.name}</h2>
                {category.note ? <p>{category.note}</p> : null}
              </div>
              <div className="site-catalog__grid">
                {category.items.map((item) => (
                  <DishCard key={item.id} item={item} slug={slug} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
