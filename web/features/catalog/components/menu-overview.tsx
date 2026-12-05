"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import {
  availabilityLabel,
  availabilityTone,
  formatPrepMinutes,
  menuItemStats,
  optionChoiceCount,
  searchMenuItems,
  sortMenuItems,
} from "../services/menu-rules";
import type { CatalogAvailability } from "../types/catalog.types";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon, PlusIcon } from "@/shared/components/icons";
import {
  DemoNote,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";
import { AvailabilityControl } from "./availability-control";
import { MenuThumb } from "./menu-thumb";

type AvailabilityFilter = "TOUT" | CatalogAvailability;

const availabilityFilters: { id: AvailabilityFilter; label: string }[] = [
  { id: "TOUT", label: "Tout" },
  { id: "DISPONIBLE", label: "Disponibles" },
  { id: "INDISPONIBLE", label: "Indisponibles" },
];

export function MenuOverview() {
  const menu = useLocalMenu();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("TOUTES");
  const [availability, setAvailability] = useState<AvailabilityFilter>("TOUT");

  const stats = menuItemStats(menu.items);
  const openCategories = menu.categories.filter((category) => category.active).length;

  const visible = useMemo(
    () =>
      sortMenuItems(
        searchMenuItems(menu.items, query, {
          categoryId: categoryId === "TOUTES" ? undefined : categoryId,
          availability: availability === "TOUT" ? undefined : availability,
        }),
        menu.categories,
      ),
    [menu.items, menu.categories, query, categoryId, availability],
  );

  const categoryName = (id: string) =>
    menu.categories.find((category) => category.id === id)?.name ?? "Catégorie inconnue";

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Carte · MENU-01</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Une carte qui dit la vérité du service.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Prix entiers en XOF, disponibilité explicite, options lisibles. Un plat retiré du
            service reste dans la carte avec son motif et son historique.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <DemoNote />
            <span className="text-xs text-ink-soft">
              Aucun plat, prix ou statut n&apos;est envoyé à un serveur.
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/menu/categories"
            className="inline-flex min-h-12 items-center justify-center border-b border-ink px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            Catégories
          </Link>
          <Link
            href="/menu/disponibilite"
            className="inline-flex min-h-12 items-center justify-center border-b border-ink px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            Disponibilité
          </Link>
          <Link
            href="/menu/nouveau"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-terracotta-strong bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <PlusIcon className="h-5 w-5" />
            Nouveau plat
          </Link>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Catalogue"
          title="La carte du service"
          description="Une ligne par plat. La recherche ne masque jamais l'état de disponibilité."
          action={
            <StatusBadge tone="lavender">
              {visible.length} plat{visible.length > 1 ? "s" : ""} affiché{visible.length > 1 ? "s" : ""}
            </StatusBadge>
          }
        >
          <form role="search" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="menu-search" className="eyebrow text-ink-soft">
              Nom ou description
            </label>
            <div className="mt-2 flex min-h-12 items-center gap-3 border-b-2 border-ink px-1">
              <MenuIcon />
              <input
                id="menu-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex. poulet, bissap, salade…"
                className="w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-soft"
              />
            </div>
          </form>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-b border-border/70 pb-3">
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
            {menu.categories.map((category) => (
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
                {category.active ? "" : " (fermée)"}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="eyebrow text-ink-soft">Disponibilité</span>
            {availabilityFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setAvailability(filter.id)}
                aria-pressed={availability === filter.id}
                className={`min-h-9 text-xs font-semibold uppercase tracking-micro transition-colors ${
                  availability === filter.id
                    ? "border-b-2 border-brand text-brand"
                    : "text-ink-soft hover:text-forest"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="border-b border-border/70 py-10 text-center">
              <p className="font-display text-2xl text-ink">Aucun plat ne correspond.</p>
              <p className="mt-2 text-sm text-ink-soft">
                Changez la recherche ou le filtre, puis créez un plat local si besoin.
              </p>
            </div>
          ) : (
            <div>
              {visible.map((item) => (
                <article
                  key={item.id}
                  className="grid gap-4 border-b border-border/70 py-5 last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                >
                  <MenuThumb item={item} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/menu/${item.id}`}
                        className="font-display text-xl leading-tight text-ink underline-offset-4 hover:underline"
                      >
                        {item.name}
                      </Link>
                      {item.origin === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
                      <StatusBadge tone={availabilityTone(item.availability)}>
                        {availabilityLabel(item.availability)}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                      <span>{categoryName(item.categoryId)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatPrepMinutes(item.prepMinutes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {optionChoiceCount(item)} choix
                      </span>
                    </p>
                    {item.description ? (
                      <p className="mt-2 max-w-xl text-sm text-ink-soft">{item.description}</p>
                    ) : null}
                    {item.availability === "INDISPONIBLE" && item.availabilityReason ? (
                      <p className="mt-2 border-l-2 border-danger pl-3 text-sm font-medium text-danger-ink">
                        Motif : {item.availabilityReason}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <p className="font-display text-2xl leading-none text-ink tabular-nums">
                      {formatXofAmount(item.unitPriceCents, item.currency)}
                    </p>
                    <AvailabilityControl item={item} />
                    <Link
                      href={`/menu/${item.id}`}
                      className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      Voir la fiche
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Repères" title="La carte en chiffres">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure value={String(stats.total)} label="Plats au catalogue" />
              <LedgerFigure
                value={String(stats.available)}
                label="Disponibles"
                note="Proposés à la prise de commande."
                tone="success"
              />
              <LedgerFigure
                value={String(stats.unavailable)}
                label="Indisponibles"
                note="Conservés avec un motif."
                tone="danger"
              />
              <LedgerFigure
                value={`${openCategories}/${menu.categories.length}`}
                label="Catégories ouvertes"
                note="Une catégorie fermée reste visible."
              />
            </div>
          </LedgerSection>

          <SignalStrip label="Décision de l'exploitant" tone="warning">
            Rendre un plat indisponible ne le supprime pas et ne le remet jamais en vente
            automatiquement. La décision et son motif restent lisibles.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-brand" fill="none">
      <path
        d="M4 6h16M4 12h16M4 18h10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
