import Link from "next/link";
import { ArrowRightIcon, PlusIcon } from "@/shared/components/icons";
import type { CatalogItem } from "../types/catalog.types";
import { MenuThumb } from "./menu-thumb";

export function MenuStageHeader({ heroItem }: { heroItem?: CatalogItem }) {
  return (
    <header className="menu-vitrine-hero">
      <div className="menu-vitrine-hero__media" aria-hidden="true">
        {heroItem ? (
          <MenuThumb
            item={heroItem}
            className="absolute inset-0 h-full w-full rounded-none border-0"
          />
        ) : null}
      </div>

      <div className="menu-vitrine-hero__content">
        <p className="menu-vitrine-hero__kicker">
          <span aria-hidden="true" />
          Notre carte
        </p>
        <h1 className="menu-vitrine-hero__title">
          Menu<em>.</em>
        </h1>
        <p className="menu-vitrine-hero__subtitle">
          Découvrez la carte de votre restaurant, plat par plat.
        </p>
        <div className="menu-vitrine-hero__actions">
          <a href="#carte-complete" className="menu-vitrine-hero__cta">
            Voir toute la carte
            <ArrowRightIcon className="h-4 w-4" />
          </a>
          <Link href="/menu/nouveau" className="menu-vitrine-hero__secondary">
            <PlusIcon className="h-4 w-4" />
            Ajouter un plat
          </Link>
        </div>
      </div>
    </header>
  );
}
