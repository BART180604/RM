"use client";

import { ArrowRightIcon } from "@/shared/components/icons";
import { pageWindow } from "../services/menu-stage";

export function MenuPagination({
  page,
  pageCount,
  from,
  to,
  total,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <nav className="menu-vitrine-pagination" aria-label="Pagination de la carte">
      <p className="menu-vitrine-pagination__summary">
        Affichage de {from} à {to} sur {total} plat{total === 1 ? "" : "s"}
      </p>

      {pageCount > 1 ? (
        <div className="menu-vitrine-pagination__controls">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Page précédente"
            className="menu-vitrine-pagination__arrow"
          >
            <ArrowRightIcon className="h-4 w-4 rotate-180" />
          </button>

          {pageWindow(page, pageCount).map((entry, index) =>
            entry === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="menu-vitrine-pagination__ellipsis">
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? "page" : undefined}
                aria-label={`Page ${entry}`}
                className={`menu-vitrine-pagination__page ${entry === page ? "is-active" : ""}`}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Page suivante"
            className="menu-vitrine-pagination__arrow"
          >
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </nav>
  );
}
