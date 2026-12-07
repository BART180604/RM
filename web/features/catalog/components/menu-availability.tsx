"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import {
  availabilityLabel,
  availabilityTone,
  formatPrepMinutes,
  menuItemStats,
  sortCategories,
  sortMenuItems,
} from "../services/menu-rules";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";
import { AvailabilityControl } from "./availability-control";
import { MenuStorageWarning } from "./menu-storage-warning";
import { MenuThumb } from "./menu-thumb";

export function MenuAvailability() {
  const menu = useLocalMenu();
  const [categoryId, setCategoryId] = useState("TOUTES");
  const stats = menuItemStats(menu.items);
  const sortedCategories = useMemo(() => sortCategories(menu.categories), [menu.categories]);
  const activeMenuName = menu.menus.find((entry) => entry.id === menu.activeMenuId)?.name ?? "Carte";

  const groups = useMemo(() => {
    const items = sortMenuItems(
      menu.items.filter((item) => categoryId === "TOUTES" || item.categoryId === categoryId),
      menu.categories,
    );
    return sortedCategories
      .map((category) => ({
        category,
        items: items.filter((item) => item.categoryId === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [menu.items, menu.categories, sortedCategories, categoryId]);

  const unavailable = menu.items.filter((item) => item.availability === "INDISPONIBLE");

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>
            {activeMenuName} · Service
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Ce qui manque doit se voir avant le service.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Un plat indisponible demande un motif, reste dans la carte et n&apos;est plus proposé à
            la commande. La remise en service reste une décision de l&apos;exploitant.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
            <DemoNote />
            <span className="text-xs text-ink-soft">
              {unavailable.length} plat{unavailable.length > 1 ? "s" : ""} indisponible
              {unavailable.length > 1 ? "s" : ""} sur cette carte.
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
          <Link
            href="/menu/categories"
            className="inline-flex min-h-12 items-center justify-center border-b border-ink px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            Catégories
          </Link>
          <Link
            href="/menu"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Retour à la carte
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <MenuStorageWarning issues={menu.storageIssues} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          eyebrow="Tableau de service"
          title="Disponibilité par catégorie"
          description="Le motif est attaché au plat, pas seulement à la couleur du badge."
        >
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border/70 pb-3">
            <button
              type="button"
              onClick={() => setCategoryId("TOUTES")}
              aria-pressed={categoryId === "TOUTES"}
              className={`min-h-9 text-xs font-semibold uppercase tracking-micro transition-colors ${
                categoryId === "TOUTES"
                  ? "border-b-2 border-brand text-brand"
                  : "text-ink-soft hover:text-forest"
              }`}
            >
              Toutes
            </button>
            {sortedCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                aria-pressed={categoryId === category.id}
                className={`min-h-9 text-xs font-semibold uppercase tracking-micro transition-colors ${
                  categoryId === category.id
                    ? "border-b-2 border-brand text-brand"
                    : "text-ink-soft hover:text-forest"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {groups.length === 0 ? (
            <div className="pt-6">
              <EmptyState
                title="Aucun plat dans cette vue"
                description="Choisissez une autre catégorie ou ajoutez un plat à la carte."
              />
            </div>
          ) : (
            <div className="space-y-8 pt-5">
              {groups.map((group) => (
                <div key={group.category.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
                    <h3 className="font-display text-2xl text-ink">{group.category.name}</h3>
                    <p className="text-xs text-ink-soft">
                      {group.items.length} plat{group.items.length > 1 ? "s" : ""}
                      {group.category.active ? "" : " · catégorie fermée"}
                    </p>
                  </div>
                  {group.items.map((item) => (
                    <article
                      key={item.id}
                      className="grid gap-4 border-b border-border/70 py-4 last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                    >
                      <MenuThumb item={item} className="h-12 w-12" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/menu/${item.id}`}
                            className="font-display text-lg text-ink underline-offset-4 hover:underline"
                          >
                            {item.name}
                          </Link>
                          <StatusBadge tone={availabilityTone(item.availability)}>
                            {availabilityLabel(item.availability)}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">
                          {formatXofAmount(item.unitPriceCents, item.currency)} ·{" "}
                          {formatPrepMinutes(item.prepMinutes)}
                        </p>
                        {item.availabilityReason ? (
                          <p className="mt-2 border-l-2 border-danger pl-3 text-sm text-danger-ink">
                            Motif : {item.availabilityReason}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <AvailabilityControl item={item} />
                        <Link
                          href={`/menu/${item.id}`}
                          className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand hover:underline"
                        >
                          Historique
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection eyebrow="Repères" title="Le service en un regard">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure value={String(stats.available)} label="Plats disponibles" tone="success" />
              <LedgerFigure value={String(stats.unavailable)} label="Plats indisponibles" tone="danger" />
              <LedgerFigure
                value={String(menu.categories.filter((category) => category.active).length)}
                label="Catégories ouvertes"
                note={`${menu.categories.length} au total, fermetures conservées.`}
              />
            </div>
          </LedgerSection>

          <SignalStrip label="Pas de revente automatique" tone="warning">
            Un plat redevenu disponible ne repasse jamais seul à la vente. L&apos;exploitant décide
            et l&apos;historique garde chaque changement.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
