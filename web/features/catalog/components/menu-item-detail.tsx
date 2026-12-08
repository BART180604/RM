"use client";

import Link from "next/link";
import { useFeaturedMenu } from "../hooks/use-featured-menu";
import { useLocalMenu } from "../hooks/use-local-menu";
import {
  availabilityLabel,
  availabilityTone,
  formatPrepMinutes,
  optionChoiceCount,
} from "../services/menu-rules";
import { formatDate } from "@/shared/utils/formatDate";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon, PencilIcon, StarIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";
import { AvailabilityControl } from "./availability-control";
import { DishGallery } from "./dish-gallery";
import { DishOrderPanel } from "./dish-order-panel";
import { MenuStorageWarning } from "./menu-storage-warning";
import { toggleFeaturedId } from "../services/local-featured";

export function MenuItemDetail({ itemId }: { itemId: string }) {
  const menu = useLocalMenu();
  const featuredIds = useFeaturedMenu();
  const item = menu.allItems.find((entry) => entry.id === itemId);
  const category = item ? menu.allCategories.find((entry) => entry.id === item.categoryId) : undefined;

  if (!item) {
    return (
      <EmptyState
        title="Plat introuvable"
        description="Ce plat n'est pas disponible sur cet appareil. Il peut avoir été créé ailleurs."
        action={
          <Link
            href="/menu"
            className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour à la carte
          </Link>
        }
      />
    );
  }

  const history = [...item.availabilityHistory].reverse();
  const photos = [
    ...new Set([item.imagePath, ...(item.galleryImagePaths ?? [])].map((path) => path.trim()).filter(Boolean)),
  ];

  return (
    <div className="menu-detail space-y-10 sm:space-y-14">
      <MenuStorageWarning issues={menu.storageIssues} />
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 pb-4">
        <Link
          href="/menu"
          className="menu-detail__back page-reveal__item"
          style={{ animationDelay: "40ms" }}
        >
          <ArrowRightIcon className="h-4 w-4 rotate-180" />
          Retour à la carte
        </Link>
        <div className="menu-detail__bar-actions page-reveal__item" style={{ animationDelay: "120ms" }}>
          <button
            type="button"
            onClick={() => toggleFeaturedId(item.id)}
            aria-pressed={featuredIds.includes(item.id)}
            className={`menu-detail__pin ${featuredIds.includes(item.id) ? "is-featured" : ""}`}
          >
            <StarIcon className="h-4 w-4" />
            {featuredIds.includes(item.id) ? "À la une" : "Mettre à la une"}
          </button>
          <Link
            href={`/menu/${item.id}/modifier`}
            className="menu-detail__edit"
          >
            <PencilIcon className="h-4 w-4" />
            Corriger la fiche
          </Link>
        </div>
      </header>

      {item.origin === "demo" ? (
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "160ms" }}>
          <DemoNote />
          <span className="text-xs text-ink-soft">
            Les modifications créent une copie de cet exemple sur cet appareil.
          </span>
        </div>
      ) : null}

      <section
        aria-labelledby="dish-title"
        className="menu-detail__hero"
      >
        <div className="menu-detail__media page-reveal__item" style={{ animationDelay: "100ms" }}>
          <DishGallery
            key={`${item.id}:${JSON.stringify(photos)}`}
            dishName={item.name}
            imagePaths={photos}
            isDemo={item.origin === "demo"}
          />
        </div>

        <div className="menu-detail__panel">
          <div className="menu-detail__chips page-reveal__item" style={{ animationDelay: "140ms" }}>
            <p className="eyebrow text-brand">{category?.name ?? "Catégorie inconnue"}</p>
            <StatusBadge tone={availabilityTone(item.availability)}>
              {availabilityLabel(item.availability)}
            </StatusBadge>
            <StatusBadge tone="lavender">
              {item.origin === "demo" ? "Exemple" : "Local · cet appareil"}
            </StatusBadge>
          </div>
          <h1
            id="dish-title"
            className="menu-detail__title page-reveal__item"
            style={{ animationDelay: "180ms" }}
          >
            {item.name}
          </h1>
          <p
            className="menu-detail__text page-reveal__item"
            style={{ animationDelay: "230ms" }}
          >
            {item.description || "Aucune description renseignée pour ce plat."}
          </p>

          <div
            className="menu-detail__price-row page-reveal__item"
            style={{ animationDelay: "280ms" }}
          >
            <div>
              <p className="eyebrow text-ink-soft">Prix à la carte</p>
              <p className="menu-detail__price">
                {formatXofAmount(item.unitPriceCents, item.currency)}
              </p>
            </div>
            <div className="menu-detail__meta">
              <p>{formatPrepMinutes(item.prepMinutes)}</p>
              <p className="mt-1">
                {optionChoiceCount(item)} choix · {photos.length} photo{photos.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div
            className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm page-reveal__item"
            style={{ animationDelay: "320ms" }}
          >
            {item.ingredients && item.ingredients.length > 0 ? (
              <p className="min-w-0">
                <span className="eyebrow text-ink-soft">Ingrédients</span>
                <span className="mt-1 block text-ink">{item.ingredients.join(" · ")}</span>
              </p>
            ) : null}
            {item.dietaryTags && item.dietaryTags.length > 0 ? (
              <p className="min-w-0">
                <span className="eyebrow text-ink-soft">Caractéristiques</span>
                <span className="mt-1 block text-ink">{item.dietaryTags.join(" · ")}</span>
              </p>
            ) : null}
            {item.allergens && item.allergens.length > 0 ? (
              <p className="min-w-0">
                <span className="eyebrow text-ink-soft">Allergènes identifiés</span>
                <span className="mt-1 block text-ink">{item.allergens.join(" · ")}</span>
              </p>
            ) : (
              <p className="min-w-0">
                <span className="eyebrow text-ink-soft">Allergènes</span>
                <span className="mt-1 block text-ink">Non renseignés dans la fiche</span>
              </p>
            )}
          </div>

          <div className="page-reveal__item" style={{ animationDelay: "360ms" }}>
            <DishOrderPanel item={item} />
          </div>
        </div>
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.75fr)]">
        <div className="space-y-10">
          <LedgerSection
            eyebrow="Service"
            title="Historique de disponibilité"
            description="Chaque changement est conservé avec son auteur et son motif."
          >
            {history.length === 0 ? (
              <p className="text-sm text-ink-soft">Aucun changement enregistré.</p>
            ) : (
              <ol>
                {history.map((entry, index) => (
                  <li
                    key={`${entry.at}-${index}`}
                    className="grid gap-2 border-b border-border/60 py-3 last:border-b-0 sm:grid-cols-[10rem_minmax(0,1fr)]"
                  >
                    <p className="eyebrow text-ink-soft">{formatDate(entry.at)}</p>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone={availabilityTone(entry.availability)}>
                          {availabilityLabel(entry.availability)}
                        </StatusBadge>
                        <span className="text-xs text-ink-soft">par {entry.author}</span>
                      </div>
                      <p className="mt-1 text-sm text-ink">{entry.reason}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </LedgerSection>

          <LedgerSection eyebrow="Gestion" title="Disponibilité du service">
            <div className="flex flex-wrap items-center gap-4">
              <AvailabilityControl item={item} />
              {item.availabilityReason ? (
                <p className="text-sm text-ink-soft">Motif : {item.availabilityReason}</p>
              ) : null}
            </div>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection eyebrow="Repères" title="Informations pratiques">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
              <LedgerFigure value={formatPrepMinutes(item.prepMinutes)} label="Préparation" />
              <LedgerFigure value={String(optionChoiceCount(item))} label="Choix proposés" />
            </div>
            <dl className="mt-5">
              <LedgerField label="Catégorie" value={category?.name ?? "Inconnue"} detail={category && !category.active ? "Catégorie fermée" : undefined} />
              <LedgerField label="Créé le" value={formatDate(item.createdAt)} />
              <LedgerField label="Modifié le" value={formatDate(item.updatedAt)} />
              <LedgerField label="Photos" value={String(photos.length)} />
            </dl>
          </LedgerSection>

          <LedgerSection eyebrow="Composition" title="Repères alimentaires">
            <div className="space-y-5">
              <FoodFact label="Ingrédients" values={item.ingredients ?? []} />
              <FoodFact label="Allergènes identifiés" values={item.allergens ?? []} />
              <FoodFact label="Caractéristiques" values={item.dietaryTags ?? []} />
            </div>
            <p className="mt-5 border-t border-border/60 pt-4 text-xs leading-5 text-ink-soft">
              Les informations sont saisies par l&apos;établissement. Faites confirmer les ingrédients
              et allergènes auprès de la cuisine avant le service.
            </p>
          </LedgerSection>

          <SignalStrip label="Allergènes : confirmation requise" tone="warning">
            Une liste vide signifie « non renseigné », pas « sans allergène ». Ne déduisez jamais
            la composition à partir du nom ou de la description.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}

function FoodFact({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="border-b border-border/60 pb-4 last:border-b-0 last:pb-0">
      <h3 className="eyebrow text-ink-soft">{label}</h3>
      {values.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-sm text-ink">
          {values.map((value, index) => (
            <li key={`${value}-${index}`}>
              {value}
              {index < values.length - 1 ? <span className="ml-3 text-brand" aria-hidden="true">·</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">Non renseignés dans la fiche.</p>
      )}
    </div>
  );
}
