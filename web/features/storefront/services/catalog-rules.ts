import { money } from "./money";
import type {
  CatalogSource,
  PublicCatalog,
  PublicCatalogItem,
  PublicCategory,
} from "../types/catalog.types";

function toPublicItem(
  item: CatalogSource["items"][number],
  categoryName: string,
): PublicCatalogItem {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    categoryId: item.categoryId,
    categoryName,
    price: money(item.unitPriceCents, item.currency),
    prepMinutes: item.prepMinutes,
    available: item.availability === "DISPONIBLE",
    imagePath: item.imagePath || item.galleryImagePaths?.[0] || null,
    gallery: [item.imagePath, ...(item.galleryImagePaths ?? [])].filter(Boolean),
    ingredients: item.ingredients ?? [],
    allergens: item.allergens ?? [],
    dietaryTags: item.dietaryTags ?? [],
    optionGroups: item.optionGroups,
  };
}

/**
 * Catalogue public : catégories ouvertes seulement, plats de ces catégories,
 * indisponibles masqués si la configuration le demande. Aucune donnée inventée,
 * aucun plat hors tenant (la source est déjà scopée par le dépôt).
 */
export function buildPublicCatalog(
  source: CatalogSource,
  options: { showUnavailable: boolean },
): PublicCatalog {
  const openCategories = source.categories
    .filter((category) => category.active)
    .slice()
    .sort((left, right) => left.position - right.position);
  const openIds = new Set(openCategories.map((category) => category.id));

  const items = source.items.filter(
    (item) =>
      openIds.has(item.categoryId) &&
      item.publicVisible !== false &&
      (options.showUnavailable || item.availability === "DISPONIBLE"),
  );

  const categories: PublicCategory[] = openCategories
    .map((category) => ({
      id: category.id,
      name: category.name,
      note: category.note,
      items: items
        .filter((item) => item.categoryId === category.id)
        .map((item) => toPublicItem(item, category.name))
        .sort((left, right) => left.name.localeCompare(right.name, "fr-FR")),
    }))
    .filter((category) => category.items.length > 0);

  return {
    categories,
    itemCount: items.length,
    availableCount: items.filter((item) => item.availability === "DISPONIBLE").length,
  };
}

export function findPublicItem(
  catalog: PublicCatalog,
  itemId: string,
): PublicCatalogItem | null {
  for (const category of catalog.categories) {
    const found = category.items.find((item) => item.id === itemId);
    if (found) {
      return found;
    }
  }
  return null;
}
