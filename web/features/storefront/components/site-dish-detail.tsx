import Link from "next/link";
import { ChevronLeftIcon } from "@/shared/components/icons";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { formatMoney, money } from "../services/money";
import type { PublicCatalogItem } from "../types/catalog.types";
import { SiteAvailability } from "./site-catalog-page";
import { SiteImage } from "./site-image";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");
}

export function SiteDishDetail({
  config,
  slug,
  item,
}: {
  config: SiteConfig;
  slug: string;
  item: PublicCatalogItem;
}) {
  return (
    <div className="site-dish">
      <Link href={`/r/${slug}/menu`} className="site-dish__back">
        <ChevronLeftIcon className="h-4 w-4" />
        Toute la carte
      </Link>

      <div className="site-dish__layout">
        <div className="site-dish__media">
          <SiteImage
            path={item.imagePath}
            alt={`Photo de ${item.name}`}
            monogram={initials(item.name)}
            className="site-dish__image"
          />
        </div>

        <div className="site-dish__panel">
          <p className="site-dish__category">
            {item.categoryName} · {config.identity.name}
          </p>
          <h1 className="site-dish__title">{item.name}</h1>
          <p className="site-dish__text">{item.description}</p>

          <p className="site-dish__price">{formatMoney(item.price)}</p>
          <p className="site-dish__meta">
            <SiteAvailability available={item.available} />
            <span>{item.prepMinutes} min de préparation</span>
          </p>

          <dl className="site-dish__facts">
            {item.ingredients.length > 0 ? (
              <div>
                <dt>Ingrédients</dt>
                <dd>{item.ingredients.join(" · ")}</dd>
              </div>
            ) : null}
            {item.dietaryTags.length > 0 ? (
              <div>
                <dt>Caractéristiques</dt>
                <dd>{item.dietaryTags.join(" · ")}</dd>
              </div>
            ) : null}
            <div>
              <dt>Allergènes</dt>
              <dd>
                {item.allergens.length > 0
                  ? item.allergens.join(" · ")
                  : "Non renseignés : demandez à la maison avant de commander."}
              </dd>
            </div>
          </dl>

          {item.optionGroups.length > 0 ? (
            <section className="site-dish__options" aria-labelledby="options-title">
              <h2 id="options-title">Options</h2>
              {item.optionGroups.map((group) => (
                <div key={group.id} className="site-dish__option-group">
                  <p className="site-dish__option-label">
                    {group.label}
                    <span>
                      {group.required ? "obligatoire" : "facultatif"} · {group.minSelections} à{" "}
                      {group.maxSelections}
                    </span>
                  </p>
                  <ul>
                    {group.choices.map((choice) => (
                      <li key={choice.id}>
                        <span>{choice.label}</span>
                        {choice.priceDeltaCents > 0 ? (
                          <span>
                            + {formatMoney(money(choice.priceDeltaCents, item.price.currency))}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ) : null}

          <p className="site-dish__note">
            Commande en ligne bientôt disponible. Appelez la maison pour commander.
          </p>
        </div>
      </div>
    </div>
  );
}
