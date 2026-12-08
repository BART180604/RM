"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useFeaturedMenu } from "../hooks/use-featured-menu";
import { useLocalMenu } from "../hooks/use-local-menu";
import { toggleFeaturedId } from "../services/local-featured";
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
import { carouselSelection, paginate } from "../services/menu-stage";
import { ArrowRightIcon, MenuIcon, PlusIcon } from "@/shared/components/icons";
import { DemoNote } from "@/shared/components/ui";
import { recordActivity } from "@/shared/utils/local-activity";
import { MenuCarousel } from "./menu-carousel";
import { MenuCatalogToolbar, type AvailabilityFilter } from "./menu-catalog-toolbar";
import { MenuCategoryCapsules } from "./menu-category-capsules";
import { MenuPagination } from "./menu-pagination";
import { MenuPlateCard } from "./menu-plate-card";
import { MenuStageHeader } from "./menu-stage-header";
import { MenuStorageWarning } from "./menu-storage-warning";

const pageSize = 12;

function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function MenuOverview() {
  const menu = useLocalMenu();
  const featuredIds = useFeaturedMenu();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("TOUTES");
  const [availability, setAvailability] = useState<AvailabilityFilter>("TOUT");
  const [page, setPage] = useState(1);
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
  const paginated = useMemo(() => paginate(visible, page, pageSize), [visible, page]);
  const stats = menuItemStats(menu.items);
  const activeMenu = menu.menus.find((entry) => entry.id === menu.activeMenuId);
  const selection = useMemo(
    () => carouselSelection(menu.items, featuredIds),
    [menu.items, featuredIds],
  );
  const heroItem = selection.items[0] ?? menu.items[0];
  const categoryNames = useMemo(
    () => new Map(menu.categories.map((category) => [category.id, category.name])),
    [menu.categories],
  );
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
    <div className="menu-vitrine">
      <MenuStorageWarning issues={menu.storageIssues} />

      <MenuStageHeader heroItem={heroItem} />

      <MenuCategoryCapsules
        items={menu.items}
        categories={menu.categories}
        activeCategoryId={categoryId}
        onSelect={(nextCategoryId) => {
          setCategoryId(nextCategoryId);
          setPage(1);
        }}
      />

      <MenuCarousel items={selection.items} curated={selection.curated} categories={menu.categories} />

      <section id="carte-complete" aria-labelledby="catalog-title" className="menu-vitrine-catalog scroll-mt-24">
        <div className="menu-vitrine-catalog__head">
          <div>
            <h2 id="catalog-title" className="menu-vitrine-catalog__title">
              Toute la carte
            </h2>
            <p className="menu-vitrine-catalog__count">
              {countLabel(visible.length, "plat")}
              {unavailableCount > 0
                ? ` · ${countLabel(unavailableCount, "indisponible")}`
                : ""}
            </p>
          </div>

          <MenuCatalogToolbar
            query={query}
            onQueryChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
            availability={availability}
            onAvailabilityChange={(value) => {
              setAvailability(value);
              setPage(1);
            }}
            resultCount={visible.length}
          />
        </div>

        {visible.length === 0 ? (
          <div className="menu-vitrine-empty">
            <p className="menu-vitrine-empty__title">Aucun plat dans cette sélection.</p>
            <p className="menu-vitrine-empty__text">
              Modifiez la recherche ou choisissez une autre catégorie.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategoryId("TOUTES");
                setAvailability("TOUT");
                setPage(1);
              }}
              className="menu-vitrine-empty__action"
            >
              Réinitialiser la sélection
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="menu-vitrine-grid">
              {paginated.items.map((item, index) => (
                <MenuPlateCard
                  key={item.id}
                  item={item}
                  categoryName={categoryNames.get(item.categoryId)}
                  index={index}
                  featured={featuredIds.includes(item.id)}
                  onToggleFeatured={toggleFeaturedId}
                />
              ))}
            </div>
            <MenuPagination
              page={paginated.page}
              pageCount={paginated.pageCount}
              from={paginated.from}
              to={paginated.to}
              total={paginated.total}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <section id="gerer-la-carte" aria-labelledby="manage-title" className="menu-manage scroll-mt-24">
        <div className="menu-manage__intro">
          <h2 id="manage-title" className="menu-manage__title">
            Gérer la carte
          </h2>
          <p className="menu-manage__text">
            {unavailableCount > 0
              ? `${countLabel(unavailableCount, "plat")} indisponible${unavailableCount > 1 ? "s" : ""} en ce moment.`
              : "Ajouter un plat, organiser les catégories et gérer la disponibilité."}
          </p>
          <DemoNote />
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
                  setPage(1);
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
