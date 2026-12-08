import type { CatalogCategory, CatalogItem } from "../types/catalog.types";

export function hasMenuPhoto(item: CatalogItem): boolean {
  return Boolean(item.imagePath || item.galleryImagePaths?.[0]);
}

/**
 * Le carrousel est photographique : seuls les plats avec photo y entrent.
 * Les plats disponibles passent devant, puis l'ordre alphabétique stable.
 * Aucune donnée n'est inventée : si rien n'a de photo, le carrousel est vide.
 */
export function carouselPool(items: readonly CatalogItem[]): CatalogItem[] {
  return items
    .filter(hasMenuPhoto)
    .slice()
    .sort((left, right) => {
      const leftRank = left.availability === "DISPONIBLE" ? 0 : 1;
      const rightRank = right.availability === "DISPONIBLE" ? 0 : 1;
      return leftRank - rightRank || left.name.localeCompare(right.name, "fr-FR");
    });
}

export type StageSlots = {
  previous: number | null;
  next: number | null;
};

export type CarouselSelection = {
  items: CatalogItem[];
  curated: boolean;
};

/**
 * Vitrine : les plats épinglés par l'exploitant d'abord, dans son ordre.
 * Sans épinglage, une sélection automatique reste affichée mais se déclare
 * comme telle. Un identifiant inconnu ou sans photo est ignoré.
 */
export function carouselSelection(
  items: readonly CatalogItem[],
  featuredIds: readonly string[],
): CarouselSelection {
  const pool = carouselPool(items);
  const curated = featuredIds
    .map((id) => pool.find((item) => item.id === id))
    .filter((item): item is CatalogItem => item !== undefined);
  if (curated.length > 0) {
    return { items: curated, curated: true };
  }
  return { items: pool, curated: false };
}

export function stageSlots(length: number, index: number): StageSlots {
  if (length <= 1) {
    return { previous: null, next: null };
  }
  const current = ((index % length) + length) % length;
  return {
    previous: (current - 1 + length) % length,
    next: (current + 1) % length,
  };
}

export type CategoryCount = {
  id: string;
  name: string;
  active: boolean;
  count: number;
};

export function categoryCounts(
  items: readonly CatalogItem[],
  categories: readonly CatalogCategory[],
): CategoryCount[] {
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    active: category.active,
    count: items.filter((item) => item.categoryId === category.id).length,
  }));
}

export type Page<T> = {
  items: T[];
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
};

export function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new Error("La taille de page doit être un entier positif.");
  }
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
    total,
  };
}

/**
 * Numéros de page affichés : première, dernière, page courante et ses
 * voisines, avec ellipses. Jamais plus de 7 entrées numériques simples.
 */
export function pageWindow(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 0) {
    return [];
  }
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const current = Math.min(Math.max(page, 1), pageCount);
  const kept = new Set<number>([1, pageCount, current - 1, current, current + 1]);
  const sorted = [...kept].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
  const window: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous !== 0 && value - previous > 1) {
      window.push("ellipsis");
    }
    window.push(value);
    previous = value;
  }
  return window;
}
