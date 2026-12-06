"use client";

import Link from "next/link";
import { useLocalMenu } from "../hooks/use-local-menu";
import {
  availabilityLabel,
  availabilityTone,
  formatPrepMinutes,
  optionChoiceCount,
} from "../services/menu-rules";
import { formatDate } from "@/shared/utils/formatDate";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon, PencilIcon } from "@/shared/components/icons";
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

export function MenuItemDetail({ itemId }: { itemId: string }) {
  const menu = useLocalMenu();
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
    <div className="space-y-6 sm:space-y-14">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 pb-4">
        <Link
          href="/menu"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "40ms" }}
        >
          <ArrowRightIcon className="h-4 w-4 rotate-180" />
          Retour à la carte
        </Link>
        <div className="flex flex-wrap gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
          <Link
            href={`/menu/${item.id}/modifier`}
            className="inline-flex min-h-11 items-center justify-center gap-2 border-b border-ink/30 px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            <PencilIcon className="h-4 w-4" />
            Corriger la fiche
          </Link>
          <Link
            href="/commandes/nouvelle"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white transition-colors hover:bg-terracotta-strong"
          >
            Utiliser en commande
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {item.origin === "demo" ? (
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "280ms" }}>
          <DemoNote />
          <span className="text-xs text-ink-soft">
            Les modifications créent une copie de cet exemple sur cet appareil.
          </span>
        </div>
      ) : null}

      <section className="grid items-center gap-8 xl:grid-cols-[minmax(0,1.12fr)_minmax(22rem,0.88fr)] xl:gap-12">
        <div className="page-reveal__item" style={{ animationDelay: "100ms" }}>
          <DishGallery
            key={`${item.id}:${JSON.stringify(photos)}`}
            dishName={item.name}
            imagePaths={photos}
            isDemo={item.origin === "demo"}
          />
        </div>

        <div className="min-w-0 py-2">
          <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "140ms" }}>
            <p className="eyebrow text-brand">{category?.name ?? "Catégorie inconnue"}</p>
            <StatusBadge tone={availabilityTone(item.availability)}>
              {availabilityLabel(item.availability)}
            </StatusBadge>
            {item.origin === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
          </div>
          <h1 className="mt-4 max-w-2xl break-words font-display text-5xl leading-[0.98] text-ink sm:text-6xl xl:text-7xl page-reveal__item" style={{ animationDelay: "180ms" }}>
            {item.name}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft page-reveal__item" style={{ animationDelay: "230ms" }}>
            {item.description || "Aucune description renseignée pour ce plat."}
          </p>

          <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-y border-border/80 py-5 page-reveal__item" style={{ animationDelay: "290ms" }}>
            <div>
              <p className="eyebrow text-ink-soft">Prix à la carte</p>
              <p className="mt-1 font-display text-4xl leading-none text-forest tabular-nums sm:text-5xl">
                {formatXofAmount(item.unitPriceCents, item.currency)}
              </p>
            </div>
            <p className="text-sm text-ink-soft">{formatPrepMinutes(item.prepMinutes)}</p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 text-sm page-reveal__item" style={{ animationDelay: "340ms" }}>
            <div>
              <p className="eyebrow text-ink-soft">Personnalisations</p>
              <p className="mt-1 font-semibold text-ink">
                {optionChoiceCount(item)} choix disponibles
              </p>
            </div>
            <div>
              <p className="eyebrow text-ink-soft">Photos</p>
              <p className="mt-1 font-semibold text-ink">
                {photos.length} photo{photos.length === 1 ? "" : "s"} renseignée{photos.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.75fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Personnalisation"
            title="Options proposées"
            description="Les minimums et maximums sont vérifiés avant l'ajout à la commande."
          >
            {item.optionGroups.length === 0 ? (
              <p className="border-l-2 border-border py-3 pl-4 text-sm text-ink-soft">
                Aucune option : le plat est ajouté tel quel.
              </p>
            ) : (
              <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
                {item.optionGroups.map((group) => (
                  <section key={group.id} className="border-t border-border pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl text-ink">{group.label}</h3>
                      <p className="text-xs text-ink-soft">
                        {group.required ? "Obligatoire" : "Facultatif"} · {group.minSelections} à{" "}
                        {group.maxSelections} choix
                      </p>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {group.choices.map((choice) => (
                        <li
                          key={choice.id}
                          className="flex items-baseline justify-between gap-3 border-b border-border/50 py-2 text-sm"
                        >
                          <span className="text-ink">{choice.label}</span>
                          {choice.priceDeltaCents > 0 ? (
                            <span className="shrink-0 font-semibold text-forest tabular-nums">
                              +{formatXofAmount(choice.priceDeltaCents)}
                            </span>
                          ) : (
                            <span className="text-xs text-ink-soft">Inclus</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </LedgerSection>

          <LedgerSection
            index="02"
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
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Repères" title="Informations pratiques">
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
            <div className="mt-5 border-t border-border/60 pt-5">
              <p className="eyebrow text-ink-soft">Disponibilité du service</p>
              <div className="mt-3">
                <AvailabilityControl item={item} />
              </div>
              {item.availabilityReason ? (
                <p className="mt-3 text-sm text-ink-soft">Motif : {item.availabilityReason}</p>
              ) : null}
            </div>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Composition" title="Repères alimentaires">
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
