"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { saveMenuCardAndCategory, setActiveMenuId } from "../services/local-menu";
import {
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
import {
  ArrowRightIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
} from "@/shared/components/icons";
import { DemoNote } from "@/shared/components/ui";
import { MenuDishBlock } from "./menu-dish-block";
import { MenuStorageWarning } from "./menu-storage-warning";
import { MenuThumb } from "./menu-thumb";

type AvailabilityFilter = "TOUT" | CatalogAvailability;

const availabilityFilters: { id: AvailabilityFilter; label: string }[] = [
  { id: "TOUT", label: "Toutes" },
  { id: "DISPONIBLE", label: "En service" },
  { id: "INDISPONIBLE", label: "Indisponibles" },
];

export function MenuOverview() {
  const menu = useLocalMenu();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("TOUTES");
  const [availability, setAvailability] = useState<AvailabilityFilter>("TOUT");
  const [creatingMenu, setCreatingMenu] = useState(false);
  const [menuName, setMenuName] = useState("");
  const [menuError, setMenuError] = useState("");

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
  const stats = menuItemStats(menu.items);
  const activeMenu = menu.menus.find((entry) => entry.id === menu.activeMenuId);
  const groups = menu.categories
    .map((category, categoryIndex) => ({
      category,
      categoryIndex,
      items: visible.filter((item) => item.categoryId === category.id),
    }))
    .filter((group) => group.items.length > 0);

  const mastheadItems = useMemo(
    () =>
      menu.items
        .filter((item) => item.imagePath || item.galleryImagePaths?.[0])
        .slice(0, 3),
    [menu.items],
  );
  const unavailableCount = menu.items.filter(
    (item) => item.availability === "INDISPONIBLE",
  ).length;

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
    <div className="menu-editorial space-y-12 sm:space-y-16">
      <MenuStorageWarning issues={menu.storageIssues} />

      <header className="menu-masthead">
        <div className="menu-masthead__meta page-reveal__item" style={{ animationDelay: "40ms" }}>
          <span>La carte · {demoTenantBrand.displayName}</span>
          <span>
            {stats.total} plat{stats.total > 1 ? "s" : ""} · {stats.available} en service ·{" "}
            {stats.unavailable} indisponible{stats.unavailable > 1 ? "s" : ""} · F CFA
          </span>
        </div>

        <div className="menu-masthead__stage">
          <div className="menu-masthead__copy">
            <h1 className="menu-masthead__title page-reveal__item" style={{ animationDelay: "110ms" }}>
              La <em>carte</em>.
            </h1>
            <p className="menu-masthead__lede page-reveal__item" style={{ animationDelay: "180ms" }}>
              Des plats nommés simplement, des prix en francs entiers, et la disponibilité dite
              franchement. Ce qui n&apos;est pas vérifié n&apos;est pas affirmé.
            </p>
            <div className="menu-masthead__actions page-reveal__item" style={{ animationDelay: "240ms" }}>
              <Link
                href="/commandes/nouvelle"
                className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white transition-colors hover:bg-terracotta-strong"
              >
                Composer une commande
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a
                href="#gerer-la-carte"
                className="inline-flex min-h-11 items-center gap-2 border-b border-ink/35 text-sm font-semibold text-ink transition-colors hover:text-brand"
              >
                Gérer la carte
              </a>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
              <DemoNote />
              <span className="text-xs text-ink-soft">Aucune opération n&apos;est envoyée.</span>
            </div>
          </div>

          <div className="menu-masthead__composition" aria-hidden="true">
            {mastheadItems.map((item, index) => (
              <div key={item.id} className={`menu-masthead__photo menu-masthead__photo--${index + 1}`}>
                <MenuThumb item={item} className="h-full w-full border-0" />
              </div>
            ))}
            {mastheadItems.length === 0 ? (
              <div className="menu-masthead__photo menu-masthead__photo--1 flex items-center justify-center bg-inset">
                <span className="font-display text-6xl text-forest">{demoTenantBrand.monogram}</span>
              </div>
            ) : null}
            <span className="menu-masthead__stamp">
              {demoTenantBrand.monogram} · {activeMenu ? activeMenu.name : "Carte principale"}
            </span>
          </div>
        </div>
      </header>

      <div className="menu-index-bar">
        <nav aria-label="Sommaire de la carte" className="menu-index">
          <button
            type="button"
            onClick={() => setCategoryId("TOUTES")}
            aria-pressed={categoryId === "TOUTES"}
            className="menu-index__entry"
          >
            <span className="menu-index__num" aria-hidden="true">
              00
            </span>
            Toute la carte
            <span className="menu-index__count">{menu.items.length}</span>
          </button>
          {menu.categories.map((category, index) => {
            const count = menu.items.filter((item) => item.categoryId === category.id).length;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                aria-pressed={categoryId === category.id}
                className="menu-index__entry"
              >
                <span className="menu-index__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {category.name}
                {!category.active ? <span className="text-danger-ink"> · fermée</span> : null}
                <span className="menu-index__count">{count}</span>
              </button>
            );
          })}
        </nav>

        <div className="menu-index__tools">
          <label className="menu-search">
            <span className="sr-only">Rechercher un plat</span>
            <SearchIcon className="h-4 w-4 shrink-0 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un plat…"
            />
          </label>
          <div className="menu-index__availability" role="group" aria-label="Filtrer par disponibilité">
            {availabilityFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setAvailability(filter.id)}
                aria-pressed={availability === filter.id}
                className="menu-index__availability-entry"
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="menu-index__total">
            {visible.length} plat{visible.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="border-y border-border py-16 text-center">
          <p className="font-display text-4xl text-ink">Aucun plat dans cette sélection.</p>
          <p className="mt-2 text-sm text-ink-soft">
            Modifiez la recherche ou choisissez une autre catégorie.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategoryId("TOUTES");
              setAvailability("TOUT");
            }}
            className="mt-5 inline-flex min-h-11 items-center rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Réinitialiser la sélection
          </button>
        </div>
      ) : (
        <div className="space-y-16 sm:space-y-24">
          {groups.map(({ category, categoryIndex, items }) => (
            <section
              key={category.id}
              aria-labelledby={`category-${category.id}`}
              className="menu-category"
            >
              <header className="menu-chapter">
                <span className="menu-chapter__index" aria-hidden="true">
                  {String(categoryIndex + 1).padStart(2, "0")}
                </span>
                <span className="menu-chapter__rule" aria-hidden="true" />
                <span className="menu-chapter__count">
                  {items.length} référence{items.length === 1 ? "" : "s"}
                </span>
                <h2 id={`category-${category.id}`} className="menu-chapter__title">
                  {category.name}
                  {!category.active ? <em className="text-danger-ink"> · fermée</em> : null}
                </h2>
                <p className="menu-chapter__note">{category.note}</p>
              </header>

              <div className="menu-dish-grid">
                {items.map((item, index) => (
                  <MenuDishBlock
                    key={item.id}
                    item={item}
                    index={index + 1}
                    variant={index === 0 ? "feature" : index % 2 === 0 ? "right" : "left"}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <section aria-labelledby="menu-signature-title" className="menu-signature">
        <span aria-hidden="true" className="menu-signature__seal">
          {demoTenantBrand.monogram}
        </span>
        <div className="menu-signature__copy">
          <p className="eyebrow text-sun-soft">Signature</p>
          <h2 id="menu-signature-title" className="menu-signature__line">
            La carte ne promet pas. <em>Elle informe.</em>
          </h2>
          <p className="menu-signature__text">
            Prix entiers en F CFA, disponibilité affichée, allergènes jamais déduits d&apos;un nom.
            {unavailableCount > 0
              ? ` ${unavailableCount} plat${unavailableCount > 1 ? "s" : ""} indisponible${unavailableCount > 1 ? "s" : ""} en ce moment.`
              : " Tous les plats sont en service en ce moment."}
          </p>
        </div>
        <div className="menu-signature__actions">
          <Link href="/commandes/nouvelle">
            Composer une commande
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link href="/menu/disponibilite">Voir la disponibilité</Link>
        </div>
      </section>

      <section id="gerer-la-carte" aria-labelledby="manage-title" className="menu-manage scroll-mt-24">
        <div className="menu-manage__intro">
          <p className="eyebrow text-brand">Gérer la carte</p>
          <h2 id="manage-title" className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">
            Une décision, une trace.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft">
            {unavailableCount === 0
              ? "Tous les plats sont en service. Une fermeture garde son motif et son historique."
              : `${unavailableCount} plat${unavailableCount > 1 ? "s" : ""} indisponible${unavailableCount > 1 ? "s" : ""} : le motif reste attaché à chaque ligne, jamais effacé.`}
          </p>
        </div>
        <nav aria-label="Actions sur la carte" className="menu-manage__links">
          <Link href="/menu/nouveau">
            <PlusIcon className="h-4 w-4" />
            Ajouter un plat
          </Link>
          <Link href="/menu/categories">
            <MenuIcon className="h-4 w-4" />
            Catégories
          </Link>
          <Link href="/menu/disponibilite">
            <MenuIcon className="h-4 w-4" />
            Disponibilité
          </Link>
        </nav>

        <details className="menu-manage__details">
          <summary>Carte affichée et création d&apos;une nouvelle carte</summary>
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <label className="block text-sm font-semibold text-ink">
              Carte affichée
              <select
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
              <span className="mt-1 block text-xs font-normal text-ink-soft">
                {activeMenu ? activeMenu.name : "Aucune carte active"} · {menu.menus.length} carte
                {menu.menus.length > 1 ? "s" : ""}
              </span>
            </label>

            <div>
              <button
                type="button"
                onClick={() => {
                  setCreatingMenu((current) => !current);
                  setMenuError("");
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 border-b border-ink/35 px-1 text-sm font-semibold text-ink transition-colors hover:text-brand"
                aria-expanded={creatingMenu}
              >
                <PlusIcon className="h-4 w-4" />
                {creatingMenu ? "Fermer" : "Nouvelle carte"}
              </button>

              {creatingMenu ? (
                <form onSubmit={addMenu} className="mt-3 space-y-3">
                  <label className="block text-sm font-semibold text-ink">
                    Nom de la carte
                    <input
                      value={menuName}
                      onChange={(event) => {
                        setMenuName(event.target.value);
                        setMenuError("");
                      }}
                      maxLength={60}
                      aria-invalid={menuError ? true : undefined}
                      aria-describedby={menuError ? "menu-card-error" : undefined}
                      className="mt-2 min-h-11 w-full border border-border bg-surface px-3 text-sm font-normal text-ink focus:border-brand focus:outline-none"
                      placeholder="Ex. : Carte du soir"
                    />
                  </label>
                  {menuError ? (
                    <p id="menu-card-error" role="alert" className="text-sm font-medium text-danger-ink">
                      {menuError}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong"
                    >
                      Créer la carte
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingMenu(false);
                        setMenuError("");
                      }}
                      className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}
