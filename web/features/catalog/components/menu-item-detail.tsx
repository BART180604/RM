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
import { MenuThumb } from "./menu-thumb";

export function MenuItemDetail({ itemId }: { itemId: string }) {
  const menu = useLocalMenu();
  const item = menu.items.find((entry) => entry.id === itemId);
  const category = item ? menu.categories.find((entry) => entry.id === item.categoryId) : undefined;

  if (!item) {
    return (
      <EmptyState
        title="Plat introuvable"
        description="Ce plat n'existe pas dans l'aperçu local. Il peut avoir été créé dans un autre navigateur."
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

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="flex min-w-0 items-start gap-5">
          <MenuThumb item={item} className="h-20 w-20 font-display text-2xl" />
          <div className="min-w-0">
            <p className="eyebrow text-brand">Fiche plat · MENU-05</p>
            <h1 className="mt-2 break-words font-display text-4xl leading-tight text-ink sm:text-5xl">
              {item.name}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <span>{category?.name ?? "Catégorie inconnue"}</span>
              <span aria-hidden="true">·</span>
              <span>{formatPrepMinutes(item.prepMinutes)}</span>
              <StatusBadge tone={availabilityTone(item.availability)}>
                {availabilityLabel(item.availability)}
              </StatusBadge>
              {item.origin === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/menu/${item.id}/modifier`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink bg-transparent px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            <PencilIcon className="h-4 w-4" />
            Corriger la fiche
          </Link>
          <Link
            href="/commandes/nouvelle"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            Utiliser en commande
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {item.origin === "demo" ? (
        <div className="flex flex-wrap items-center gap-3">
          <DemoNote />
          <span className="text-xs text-ink-soft">
            Les modifications faites ici créent une copie locale de cet exemple.
          </span>
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Le plat"
            title="Prix et service"
            description="Le prix affiché est celui du catalogue actuel. Une commande passée conserve son prix d'origine."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <LedgerFigure value={formatXofAmount(item.unitPriceCents, item.currency)} label="Prix actuel" />
              <LedgerFigure value={formatPrepMinutes(item.prepMinutes)} label="Temps de préparation" />
            </div>
            {item.description ? (
              <p className="mt-5 border-l-4 border-terracotta bg-brand-tint/50 px-4 py-3 text-sm text-ink">
                {item.description}
              </p>
            ) : (
              <p className="mt-5 text-sm text-ink-soft">Aucune description renseignée.</p>
            )}
            <dl className="mt-4">
              <LedgerField label="Catégorie" value={category?.name ?? "Inconnue"} detail={category && !category.active ? "Catégorie fermée" : undefined} />
              <LedgerField label="Créé le" value={formatDate(item.createdAt)} />
              <LedgerField label="Dernière modification" value={formatDate(item.updatedAt)} />
              <LedgerField label="Photo" value={item.imagePath || "Aucune référence"} />
            </dl>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Options"
            title="Personnalisations proposées"
            description="Les minimums et maximums sont vérifiés avant l'ajout à la commande."
          >
            {item.optionGroups.length === 0 ? (
              <p className="border-l-2 border-border py-3 pl-4 text-sm text-ink-soft">
                Aucune option : le plat est ajouté tel quel.
              </p>
            ) : (
              <div className="space-y-5">
                {item.optionGroups.map((group) => (
                  <div key={group.id} className="border-t border-border pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl text-ink">{group.label}</h3>
                      <p className="text-xs text-ink-soft">
                        {group.required ? "Obligatoire" : "Facultatif"} · {group.minSelections} à{" "}
                        {group.maxSelections} choix
                      </p>
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {group.choices.map((choice) => (
                        <li
                          key={choice.id}
                          className="border border-border bg-surface px-3 py-1.5 text-xs text-ink"
                        >
                          {choice.label}
                          {choice.priceDeltaCents > 0 ? (
                            <span className="ml-2 font-semibold text-forest tabular-nums">
                              +{formatXofAmount(choice.priceDeltaCents)}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Disponibilité"
            title="Décisions et motifs"
            description="Chaque changement de disponibilité est conservé, du plus récent au plus ancien."
            action={<AvailabilityControl item={item} />}
          >
            {history.length === 0 ? (
              <p className="text-sm text-ink-soft">Aucun changement enregistré.</p>
            ) : (
              <ol className="space-y-0">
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
          <LedgerSection index="04" eyebrow="Repères" title="Lecture rapide">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(optionChoiceCount(item))}
                label="Choix d'options"
                note={`${item.optionGroups.length} groupe${item.optionGroups.length > 1 ? "s" : ""}`}
              />
              <LedgerFigure
                value={String(history.length)}
                label="Changements de disponibilité"
                note="Historique conservé localement."
              />
            </div>
            <dl className="mt-6">
              <LedgerField label="État actuel" value={availabilityLabel(item.availability)} />
              <LedgerField
                label="Motif en cours"
                value={item.availabilityReason || "Aucun"}
              />
            </dl>
          </LedgerSection>

          <SignalStrip label="Aucune suppression" tone="neutral">
            Retirer un plat du service ne l&apos;efface pas. La fiche, ses options et son historique
            restent consultables.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
