"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { saveMenuCardAndCategory, setActiveMenuId } from "../services/local-menu";
import {
  availabilityLabel,
  availabilityTone,
  createCategory,
  createMenuCard,
  formatPrepMinutes,
  hasErrors,
  menuItemStats,
  searchMenuItems,
  sortMenuItems,
  validateMenuCardDraft,
} from "../services/menu-rules";
import type { CatalogAvailability, CatalogItem } from "../types/catalog.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { recordActivity } from "@/shared/utils/local-activity";
import {
  ArrowRightIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
} from "@/shared/components/icons";
import { DemoNote, StatusBadge } from "@/shared/components/ui";
import { MenuDishBlock, type MenuDishVariant } from "./menu-dish-block";
import { MenuStorageWarning } from "./menu-storage-warning";
import { MenuThumb } from "./menu-thumb";

type AvailabilityFilter = "TOUT" | CatalogAvailability;

const availabilityFilters: { id: AvailabilityFilter; label: string }[] = [
  { id: "TOUT", label: "Toutes" },
  { id: "DISPONIBLE", label: "En service" },
  { id: "INDISPONIBLE", label: "Indisponibles" },
];

const editorialCycle: MenuDishVariant[] = ["editorial", "editorial-reverse", "compact", "compact"];

function variantFor(index: number): MenuDishVariant {
  if (index === 0) {
    return "feature";
  }
  return editorialCycle[(index - 1) % editorialCycle.length] ?? "compact";
}

function hasPhoto(item: CatalogItem): boolean {
  return Boolean(item.imagePath || item.galleryImagePaths?.[0]);
}

function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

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
    .map((category) => ({
      category,
      items: visible.filter((item) => item.categoryId === category.id),
    }))
    .filter((group) => group.items.length > 0);

  const heroItem = useMemo(
    () =>
      menu.items.find((item) => hasPhoto(item) && item.availability === "DISPONIBLE") ??
      menu.items.find(hasPhoto) ??
      menu.items[0],
    [menu.items],
  );
  const featureDish = useMemo(() => {
    const withPhoto = visible.filter(hasPhoto);
    const pool = withPhoto.length > 0 ? withPhoto : visible;
    const serving = pool.filter((item) => item.availability === "DISPONIBLE");
    const ordered = serving.length > 0 ? serving : pool;
    return ordered.find((item) => item.id !== heroItem?.id) ?? ordered[0];
  }, [visible, heroItem]);
  const featureCategory = featureDish
    ? menu.categories.find((category) => category.id === featureDish.categoryId)
    : undefined;

  const unavailableCount = stats.unavailable;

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
        <div className="menu-masthead__media page-reveal__image" aria-hidden="true">
          {heroItem ? (
            <MenuThumb item={heroItem} className="absolute inset-0 h-full w-full border-0" />
          ) : (
            <div className="menu-masthead__fallback">
              <span>{demoTenantBrand.monogram}</span>
            </div>
          )}
        </div>
        <span className="menu-masthead__orbit" aria-hidden="true" />

        <div className="menu-masthead__content">
          <div
            className="menu-masthead__meta page-reveal__item"
            style={{ animationDelay: "40ms" }}
          >
            <span>Menu · {demoTenantBrand.displayName}</span>
            <span>{activeMenu?.name ?? "Carte principale"} · Prix en F CFA</span>
          </div>

          <p
            className="menu-masthead__kicker page-reveal__item"
            style={{ animationDelay: "90ms" }}
          >
            <span className="menu-focus-pulse" aria-hidden="true" />
            La carte du service
          </p>

          <h1
            className="menu-masthead__title page-reveal__item"
            style={{ animationDelay: "140ms" }}
          >
            Menu<em>.</em>
          </h1>

          <div
            className="menu-masthead__focus page-reveal__item"
            style={{ animationDelay: "200ms" }}
          >
            <span className="menu-masthead__focus-number">{stats.available}</span>
            <div className="menu-masthead__focus-copy">
              <p className="menu-masthead__focus-title">
                plat{stats.available === 1 ? "" : "s"}
                <span>en service</span>
              </p>
              <p className="menu-masthead__focus-detail">
                {countLabel(stats.unavailable, "indisponible")} ·{" "}
                {countLabel(menu.categories.length, "catégorie")} ·{" "}
                {countLabel(stats.total, "référence")}
              </p>
            </div>
          </div>

          <p
            className="menu-masthead__support page-reveal__item"
            style={{ animationDelay: "260ms" }}
          >
            Prix entiers en F CFA, disponibilité affichée et photographies des plats de la carte.
          </p>

          <div
            className="menu-masthead__actions page-reveal__item"
            style={{ animationDelay: "320ms" }}
          >
            <Link href="/menu/nouveau" className="menu-masthead__primary">
              <PlusIcon className="h-4 w-4" />
              Ajouter un plat
            </Link>
            <Link href="/commandes/nouvelle" className="menu-masthead__secondary">
              Composer une commande
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <a href="#gerer-la-carte" className="menu-masthead__tertiary">
              Gérer la carte
            </a>
          </div>

          <div
            className="menu-masthead__note page-reveal__item"
            style={{ animationDelay: "380ms" }}
          >
            <DemoNote />
            <span>Aucune opération n&apos;est envoyée.</span>
          </div>
        </div>

        <div
          className="menu-masthead__aside page-reveal__item"
          style={{ animationDelay: "420ms" }}
          aria-hidden="true"
        >
          <p className="menu-masthead__aside-label">En carte</p>
          <p className="menu-masthead__aside-value">{stats.total}</p>
          <p className="menu-masthead__aside-note">références au menu</p>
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
            Toute la carte
            <span className="menu-index__count">{menu.items.length}</span>
          </button>
          {menu.categories.map((category) => {
            const count = menu.items.filter((item) => item.categoryId === category.id).length;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                aria-pressed={categoryId === category.id}
                className="menu-index__entry"
              >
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
            {countLabel(visible.length, "plat")}
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="menu-empty">
          <p className="eyebrow text-brand">Aucun résultat</p>
          <p className="menu-empty__title">Aucun plat dans cette sélection.</p>
          <p className="menu-empty__text">
            Modifiez la recherche ou choisissez une autre catégorie. La carte complète reste
            disponible en un geste.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategoryId("TOUTES");
              setAvailability("TOUT");
            }}
            className="menu-empty__action"
          >
            Réinitialiser la sélection
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="menu-sections">
          {groups.map(({ category, items }) => (
            <section
              key={category.id}
              aria-labelledby={`category-${category.id}`}
              className="menu-category"
            >
              <header className="menu-chapter">
                <span className="menu-chapter__rule" aria-hidden="true" />
                <span className="menu-chapter__count">
                  {countLabel(items.length, "référence")}
                </span>
                <h2 id={`category-${category.id}`} className="menu-chapter__title">
                  {category.name}
                  {!category.active ? <em className="text-danger-ink"> · fermée</em> : null}
                </h2>
                {category.note ? <p className="menu-chapter__note">{category.note}</p> : null}
              </header>

              <div className="menu-dish-rhythm">
                {items.map((item, index) => (
                  <MenuDishBlock key={item.id} item={item} variant={variantFor(index)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {featureDish ? (
        <section className="menu-feature" aria-labelledby="menu-feature-title">
          <div className="menu-feature__media" aria-hidden="true">
            <MenuThumb
              item={featureDish}
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
          <div className="menu-feature__content">
            <p
              className="menu-feature__eyebrow page-reveal__item"
              style={{ animationDelay: "40ms" }}
            >
              À la une · {featureCategory?.name ?? "La carte"}
            </p>
            <h2
              id="menu-feature-title"
              className="menu-feature__title page-reveal__item"
              style={{ animationDelay: "90ms" }}
            >
              {featureDish.name}
            </h2>
            <p
              className="menu-feature__text page-reveal__item"
              style={{ animationDelay: "140ms" }}
            >
              {featureDish.description}
            </p>
            <div
              className="menu-feature__meta page-reveal__item"
              style={{ animationDelay: "190ms" }}
            >
              <span className="menu-feature__price">
                {formatXofAmount(featureDish.unitPriceCents, featureDish.currency)}
              </span>
              <span>{formatPrepMinutes(featureDish.prepMinutes)}</span>
              <StatusBadge tone={availabilityTone(featureDish.availability)}>
                {availabilityLabel(featureDish.availability)}
              </StatusBadge>
            </div>
            <Link
              href={`/menu/${featureDish.id}`}
              className="menu-feature__link page-reveal__item"
              style={{ animationDelay: "240ms" }}
            >
              Voir la fiche
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </section>
      ) : null}

      <section className="menu-manifesto" aria-labelledby="menu-manifesto-title">
        <div className="menu-manifesto__copy">
          <p className="eyebrow text-brand">La carte, sans détour</p>
          <h2 id="menu-manifesto-title" className="menu-manifesto__line">
            La carte ne promet pas. <em>Elle informe.</em>
          </h2>
        </div>
        <div className="menu-manifesto__aside">
          <p className="menu-manifesto__text">
            Prix entiers en F CFA, disponibilité affichée, allergènes jamais déduits d&apos;un nom.
            {unavailableCount > 0
              ? ` ${countLabel(unavailableCount, "plat")} indisponible${unavailableCount > 1 ? "s" : ""} en ce moment.`
              : " Tous les plats sont en service en ce moment."}
          </p>
          <div className="menu-manifesto__actions">
            <Link href="/commandes/nouvelle">
              Composer une commande
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/menu/disponibilite">Voir la disponibilité</Link>
          </div>
        </div>
      </section>

      <section id="gerer-la-carte" aria-labelledby="manage-title" className="menu-manage scroll-mt-24">
        <div className="menu-manage__intro">
          <p className="eyebrow text-brand">Gérer la carte</p>
          <h2 id="manage-title" className="menu-manage__title">
            Une décision, une trace.
          </h2>
          <p className="menu-manage__text">
            {unavailableCount === 0
              ? "Tous les plats sont en service. Une fermeture garde son motif et son historique."
              : `${countLabel(unavailableCount, "plat")} indisponible${unavailableCount > 1 ? "s" : ""} : le motif reste attaché à chaque ligne, jamais effacé.`}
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
