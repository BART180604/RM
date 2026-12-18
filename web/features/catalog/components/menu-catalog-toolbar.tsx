"use client";

import { SearchIcon } from "@/shared/components/icons";
import type { CatalogAvailability } from "../types/catalog.types";

export type AvailabilityFilter = "TOUT" | CatalogAvailability;

const availabilityFilters: { id: AvailabilityFilter; label: string }[] = [
  { id: "TOUT", label: "Toutes" },
  { id: "DISPONIBLE", label: "En service" },
  { id: "INDISPONIBLE", label: "Indisponibles" },
];

export function MenuCatalogToolbar({
  query,
  onQueryChange,
  availability,
  onAvailabilityChange,
  resultCount,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  availability: AvailabilityFilter;
  onAvailabilityChange: (value: AvailabilityFilter) => void;
  resultCount: number;
}) {
  return (
    <div className="menu-vitrine-toolbar">
      <label className="menu-vitrine-search motion-search">
        <span className="sr-only">Rechercher un plat</span>
        <SearchIcon className="h-4 w-4 shrink-0 text-ink-soft" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Rechercher un plat..."
        />
      </label>

      <details className="menu-vitrine-filters">
        <summary className="menu-vitrine-filters__summary">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          Filtres
          {availability !== "TOUT" ? (
            <span className="menu-vitrine-filters__active" aria-hidden="true" />
          ) : null}
        </summary>
        <div className="menu-vitrine-filters__panel">
          <p className="menu-vitrine-filters__label">Disponibilité</p>
          <div
            className="menu-vitrine-filters__options"
            role="group"
            aria-label="Filtrer par disponibilité"
          >
            {availabilityFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={availability === filter.id}
                onClick={(event) => {
                  onAvailabilityChange(filter.id);
                  event.currentTarget.closest("details")?.removeAttribute("open");
                }}
                className={`menu-vitrine-filters__option ${
                  availability === filter.id ? "is-active" : ""
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <p className="menu-vitrine-filters__count">
            {resultCount} plat{resultCount === 1 ? "" : "s"} affiché{resultCount === 1 ? "" : "s"}
          </p>
        </div>
      </details>
    </div>
  );
}
