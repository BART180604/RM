"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { saveMenuCardAndCategory, setActiveMenuId } from "../services/local-menu";
import {
  availabilityLabel,
  availabilityTone,
  createCategory,
  createMenuCard,
  hasErrors,
  menuItemStats,
  searchMenuItems,
  sortMenuItems,
  validateMenuCardDraft,
} from "../services/menu-rules";
import type { CatalogAvailability } from "../types/catalog.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { recordActivity } from "@/shared/utils/local-activity";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { ArrowRightIcon, PlusIcon, SearchIcon } from "@/shared/components/icons";
import { DemoNote, StatusBadge } from "@/shared/components/ui";
import { AvailabilityControl } from "./availability-control";
import { MenuThumb } from "./menu-thumb";

type AvailabilityFilter = "TOUT" | CatalogAvailability;

const availabilityFilters: { id: AvailabilityFilter; label: string }[] = [
  { id: "TOUT", label: "Toutes" },
  { id: "DISPONIBLE", label: "En service" },
  { id: "INDISPONIBLE", label: "Indisponibles" },
];

const cardLayouts = [
  "sm:col-span-6 lg:col-span-7",
  "sm:col-span-6 lg:col-span-5",
  "sm:col-span-6 lg:col-span-4",
  "sm:col-span-6 lg:col-span-4",
  "sm:col-span-6 lg:col-span-4",
];

export function MenuOverview() {
  const menu = useLocalMenu();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("TOUTES");
  const [availability, setAvailability] = useState<AvailabilityFilter>("TOUT");
  const [creatingMenu, setCreatingMenu] = useState(false);
  const [menuName, setMenuName] = useState("");
  const [menuError, setMenuError] = useState("");

  const stats = menuItemStats(menu.items);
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
  const activeMenu = menu.menus.find((entry) => entry.id === menu.activeMenuId);
  const groups = menu.categories
    .map((category) => ({
      category,
      items: visible.filter((item) => item.categoryId === category.id),
    }))
    .filter((group) => group.items.length > 0);

  function addMenu(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMenuError("");
    const errors = validateMenuCardDraft({ name: menuName }, menu.menus);
    if (hasErrors(errors)) {
      setMenuError(errors.name ?? "Vérifiez le nom de la carte.");
      return;
    }

    try {
      const createdAt = new Date().toISOString();
      const card = createMenuCard(
        { name: menuName },
        { id: `CARTE-${crypto.randomUUID()}`, createdAt, existing: menu.menus },
      );
      const category = createCategory(
        { name: "Plats", note: "" },
        {
          id: `CAT-${crypto.randomUUID()}`,
          createdAt,
          menuId: card.id,
        },
      );
      saveMenuCardAndCategory(card, category);
      recordActivity({
        actor: "Propriétaire",
        action: "Carte créée",
        targetType: "MENU",
        targetId: card.id,
        detail: card.name,
      });
      setMenuName("");
      setCreatingMenu(false);
    } catch (caught) {
      setMenuError(caught instanceof Error ? caught.message : "La carte n'a pas pu être créée.");
    }
  }

  return (
    <div className="space-y-10 sm:space-y-14">
      <header className="grid overflow-hidden border-b border-ink/15 lg:min-h-[25rem] lg:grid-cols-[1fr_0.92fr]">
        <div className="flex flex-col justify-center py-8 sm:py-12 lg:py-10 lg:pr-10">
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>La carte · {demoTenantBrand.displayName}</p>
          <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[0.98] text-ink sm:text-6xl xl:text-7xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            La carte du Comptoir.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-ink-soft sm:text-base page-reveal__item" style={{ animationDelay: "200ms" }}>
            Les plats, leurs prix et leur disponibilité, réunis dans une carte claire et facile à
            faire évoluer.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "250ms" }}>
            <DemoNote />
            <span className="text-xs text-ink-soft">Aucune opération n&apos;est envoyée.</span>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
            <Link
              href="/menu/nouveau"
              className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white transition-colors hover:bg-terracotta-strong"
            >
              <PlusIcon className="h-4 w-4" />
              Ajouter un plat
            </Link>
            <Link
              href="/commandes/nouvelle"
              className="inline-flex min-h-11 items-center gap-2 border-b border-ink/35 text-sm font-semibold text-ink transition-colors hover:text-brand"
            >
              Ouvrir une commande
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <figure className="relative -mx-4 aspect-[4/3] min-h-64 overflow-hidden bg-surface-muted sm:-mx-6 lg:mx-0 lg:self-center">
          <Image
            src="/images/production-hero.webp"
            alt="Assiette de cuisine"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover object-center page-reveal__image"
          />
          <figcaption className="absolute bottom-4 left-4 bg-canvas/90 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
            Photographie culinaire
          </figcaption>
        </figure>
      </header>

      <section
        aria-label="Choisir une carte"
        className="space-y-4 border-b border-border/70 pb-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid gap-3 sm:grid-cols-[minmax(14rem,22rem)_auto] sm:items-end">
            <label className="block text-sm font-semibold text-ink">
              Carte affichée
              <select
                aria-label="Carte affichée"
                value={menu.activeMenuId}
                onChange={(event) => {
                  setActiveMenuId(event.target.value);
                  setCategoryId("TOUTES");
                }}
                className="mt-2 min-h-11 w-full border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {menu.menus.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setCreatingMenu((current) => !current);
                setMenuError("");
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 border-b border-ink/35 px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
            >
              <PlusIcon className="h-4 w-4" />
              Nouvelle carte
            </button>
          </div>
          <p className="max-w-md text-xs leading-5 text-ink-soft">
            Chaque carte garde ses propres catégories et plats. Les données restent sur cet appareil.
          </p>
        </div>
        {creatingMenu ? (
          <form onSubmit={addMenu} className="grid w-full gap-3 sm:grid-cols-[minmax(14rem,22rem)_auto] sm:items-end">
            <label className="block text-sm font-semibold text-ink">
              Nom de la carte
              <input
                autoFocus
                value={menuName}
                onChange={(event) => {
                  setMenuName(event.target.value);
                  setMenuError("");
                }}
                maxLength={60}
                placeholder="Ex. : Menu du soir"
                className="mt-2 min-h-11 w-full border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                aria-describedby={menuError ? "menu-card-error" : undefined}
              />
              {menuError ? (
                <span id="menu-card-error" className="mt-1 block text-sm text-danger-ink" role="alert">
                  {menuError}
                </span>
              ) : null}
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="min-h-11 rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest/90"
              >
                Créer la carte
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatingMenu(false);
                  setMenuError("");
                }}
                className="min-h-11 px-3 text-sm font-semibold text-ink-soft hover:text-ink"
              >
                Annuler
              </button>
            </div>
          </form>
        ) : null}
        <p className="sr-only" aria-live="polite">
          Carte sélectionnée : {activeMenu?.name ?? "aucune"}
        </p>
      </section>

      <section aria-label="État de la carte" className="grid grid-cols-2 border-y border-border/70 sm:grid-cols-4">
        <MenuStat value={stats.total} label="Plats référencés" />
        <MenuStat value={stats.available} label="En service" tone="success" />
        <MenuStat value={stats.unavailable} label="Indisponibles" tone="warning" />
        <MenuStat value={menu.categories.filter((category) => category.active).length} label="Catégories ouvertes" />
      </section>

      <section aria-labelledby="menu-items-title" className="space-y-8">
        <div className="flex flex-col gap-5 border-b border-ink/15 pb-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="eyebrow text-brand">Explorer la carte</p>
            <h2 id="menu-items-title" className="mt-2 font-display text-4xl text-ink sm:text-5xl">
              Les plats du service
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(14rem,1fr)_auto] xl:w-[min(100%,42rem)]">
            <label className="flex min-h-11 items-center gap-3 border-b border-border px-1">
              <SearchIcon className="h-4 w-4 text-ink-soft" />
              <span className="sr-only">Rechercher un plat</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un plat…"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
              />
            </label>
            <Link
              href="/menu/categories"
              className="inline-flex min-h-11 items-center justify-start gap-2 text-sm font-semibold text-ink hover:text-brand"
            >
              Gérer les catégories
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <nav aria-label="Catégories de la carte" className="flex gap-x-6 gap-y-2 overflow-x-auto border-b border-border/60">
          <CategoryFilter
            active={categoryId === "TOUTES"}
            label="Toute la carte"
            onClick={() => setCategoryId("TOUTES")}
          />
          {menu.categories.map((category) => (
            <CategoryFilter
              key={category.id}
              active={categoryId === category.id}
              label={category.active ? category.name : `${category.name} · fermée`}
              onClick={() => setCategoryId(category.id)}
            />
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="eyebrow text-ink-soft">Disponibilité</span>
          {availabilityFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setAvailability(filter.id)}
              aria-pressed={availability === filter.id}
              className={`min-h-9 border-b text-xs font-semibold transition-colors ${
                availability === filter.id
                  ? "border-brand text-brand"
                  : "border-transparent text-ink-soft hover:text-forest"
              }`}
            >
              {filter.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-ink-soft">
            {visible.length} plat{visible.length === 1 ? "" : "s"}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="border-y border-border py-12 text-center">
            <p className="font-display text-3xl text-ink">Aucun plat dans cette sélection.</p>
            <p className="mt-2 text-sm text-ink-soft">Modifiez la recherche ou choisissez une autre catégorie.</p>
          </div>
        ) : (
          groups.map(({ category, items }) => (
            <section key={category.id} aria-labelledby={`category-${category.id}`} className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-border/70 pb-2">
                <h3 id={`category-${category.id}`} className="font-display text-3xl text-ink">
                  {category.name}
                </h3>
                <span className="text-xs text-ink-soft">
                  {items.length} référence{items.length === 1 ? "" : "s"}
                  {!category.active ? " · catégorie fermée" : ""}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-12">
                {items.map((item, index) => {
                  const imagePath = item.imagePath || item.galleryImagePaths?.[0];
                  const photoCount = new Set(
                    [item.imagePath, ...(item.galleryImagePaths ?? [])]
                      .map((path) => path.trim())
                      .filter(Boolean),
                  ).size;
                  const layout = cardLayouts[index % cardLayouts.length];
                  const imageRatio = index % 3 === 0 ? "aspect-[4/3]" : "aspect-[5/4]";

                  return (
                    <article key={item.id} className={`min-w-0 ${layout}`}>
                      <Link
                        href={`/menu/${item.id}`}
                        className={`group relative mb-4 block overflow-hidden bg-surface-muted ${imageRatio}`}
                        aria-label={`Voir la fiche de ${item.name}`}
                      >
                        {imagePath ? (
                          <MenuThumb
                            item={item}
                            className="absolute inset-0 h-full w-full border-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.035]"
                          />
                        ) : (
                          <span className="absolute inset-0 flex items-center justify-center bg-inset">
                            <span className="flex h-[54%] aspect-square items-center justify-center rounded-full border border-ink/10 bg-surface font-display text-5xl text-forest">
                              {item.name.slice(0, 1).toLocaleUpperCase("fr-FR")}
                            </span>
                            <span className="absolute bottom-3 left-3 bg-canvas/90 px-2 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-ink-soft">
                              Photo à renseigner
                            </span>
                          </span>
                        )}
                        <span className="absolute right-3 top-3">
                          <StatusBadge tone={availabilityTone(item.availability)}>
                            {availabilityLabel(item.availability)}
                          </StatusBadge>
                        </span>
                        {imagePath && item.origin === "demo" ? (
                          <span className="absolute bottom-3 left-3 bg-canvas/90 px-2 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-ink-soft">
                            Photographie culinaire
                          </span>
                        ) : null}
                        {photoCount > 1 ? (
                          <span className="absolute bottom-3 right-3 rounded-full bg-forest/90 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-white">
                            {photoCount} vues
                          </span>
                        ) : null}
                      </Link>

                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <h4 className="font-display text-2xl leading-tight text-ink sm:text-3xl">
                              <Link href={`/menu/${item.id}`} className="decoration-brand underline-offset-4 group-hover:underline">
                                {item.name}
                              </Link>
                            </h4>
                            {item.origin === "demo" ? <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-soft">Exemple</span> : null}
                          </div>
                          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">{item.description}</p>
                        </div>
                        <p className="shrink-0 font-display text-2xl leading-none text-forest tabular-nums">
                          {formatXofAmount(item.unitPriceCents, item.currency)}
                        </p>
                      </div>

                      {item.availability === "INDISPONIBLE" && item.availabilityReason ? (
                        <p className="mt-3 border-l-2 border-danger pl-3 text-xs text-danger-ink">
                          {item.availabilityReason}
                        </p>
                      ) : null}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                        <Link
                          href={`/menu/${item.id}`}
                          className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-ink hover:text-brand"
                        >
                          Détails du plat
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                        <AvailabilityControl item={item} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </section>
    </div>
  );
}

function MenuStat({
  value,
  label,
  tone = "neutral",
}: {
  value: number;
  label: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const textColor = tone === "success" ? "text-success" : tone === "warning" ? "text-warning-ink" : "text-ink";
  return (
    <div className="border-r border-border/60 px-3 py-4 last:border-r-0 sm:px-5 sm:py-5">
      <p className={`font-display text-3xl leading-none tabular-nums sm:text-4xl ${textColor}`}>{value}</p>
      <p className="mt-2 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-soft sm:text-xs">
        {label}
      </p>
    </div>
  );
}

function CategoryFilter({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-11 shrink-0 border-b-2 text-sm transition-colors ${
        active ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-forest"
      }`}
    >
      {label}
    </button>
  );
}
