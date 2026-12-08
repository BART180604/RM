"use client";

import type { CatalogCategory, CatalogItem } from "../types/catalog.types";
import { categoryCounts } from "../services/menu-stage";

export function MenuCategoryCapsules({
  items,
  categories,
  activeCategoryId,
  onSelect,
}: {
  items: readonly CatalogItem[];
  categories: readonly CatalogCategory[];
  activeCategoryId: string;
  onSelect: (categoryId: string) => void;
}) {
  const counts = categoryCounts(items, categories);

  return (
    <div className="menu-vitrine-capsules-row">
      <div
        className="menu-vitrine-capsules"
        role="group"
        aria-label="Filtrer la carte par catégorie"
      >
        <button
          type="button"
          onClick={() => onSelect("TOUTES")}
          aria-pressed={activeCategoryId === "TOUTES"}
          className={`menu-vitrine-capsule ${activeCategoryId === "TOUTES" ? "is-active" : ""}`}
        >
          Tous les plats
          <span className="menu-vitrine-capsule__count">{items.length}</span>
        </button>
        {counts.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            aria-pressed={activeCategoryId === category.id}
            className={`menu-vitrine-capsule ${activeCategoryId === category.id ? "is-active" : ""}`}
          >
            {category.name}
            {!category.active ? <span className="menu-vitrine-capsule__closed">fermée</span> : null}
            <span className="menu-vitrine-capsule__count">{category.count}</span>
          </button>
        ))}
      </div>

      <svg
        className="menu-vitrine-sprig"
        viewBox="0 0 96 56"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 50C28 44 52 32 92 6" />
        <path d="M24 45c-2-8 1-13 8-16 1 7-2 12-8 16Z" />
        <path d="M40 38c-1-8 3-13 10-15 0 7-4 12-10 15Z" />
        <path d="M56 30c-1-7 3-12 10-14 0 7-4 11-10 14Z" />
        <path d="M48 33c6 2 12 1 17-4-5-4-11-3-17 4Z" />
        <path d="M32 42c6 2 12 1 17-4-5-4-11-3-17 4Z" />
        <path d="M66 23c5 1 10 0 14-4-4-3-9-2-14 4Z" />
      </svg>
    </div>
  );
}
