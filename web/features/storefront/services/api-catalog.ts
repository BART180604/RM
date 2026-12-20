import type { CatalogCategory, CatalogItem } from "../../catalog/types/catalog.types";
import type { CatalogSource } from "../types/catalog.types";

export type ApiMenu = {
  tenantName: string;
  tenantSlug: string;
  currency: string;
  categories: Array<{
    id: string;
    name: string;
    items: Array<{
      id: string;
      name: string;
      description: string | null;
      priceCents: number;
      photoUrl: string | null;
      allergens: string | null;
      prepMinutes: number;
      available: boolean;
      availabilityReason: string | null;
      modifierGroups: Array<{
        id: string;
        name: string;
        isRequired: boolean;
        minSelections: number;
        maxSelections: number;
        options: Array<{
          id: string;
          name: string;
          priceDeltaCents: number;
          isAvailable: boolean;
        }>;
      }>;
    }>;
  }>;
};

/**
 * Traduit la carte publique de l'API vers le vocabulaire du catalogue web.
 * Les identifiants d'options restent ceux de l'API : le panier renvoie donc
 * exactement ce que le serveur sait revérifier.
 */
export function mapApiMenu(menu: ApiMenu, timestamp = new Date().toISOString()): CatalogSource {
  const categories: CatalogCategory[] = menu.categories.map((category, index) => ({
    id: category.id,
    menuId: "menu-public",
    name: category.name,
    position: index,
    active: true,
    note: "",
    closures: [],
    origin: "local",
    createdAt: timestamp,
  }));

  const items: CatalogItem[] = menu.categories.flatMap((category) =>
    category.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description ?? "",
      categoryId: category.id,
      unitPriceCents: item.priceCents,
      // Le type monétaire web est encore XOF-only (limite existante).
      currency: "XOF" as const,
      optionGroups: item.modifierGroups.map((group) => ({
        id: group.id,
        label: group.name,
        required: group.isRequired,
        minSelections: group.minSelections,
        maxSelections: group.maxSelections,
        choices: group.options.map((option) => ({
          id: option.id,
          label: option.name,
          priceDeltaCents: option.priceDeltaCents,
        })),
      })),
      prepMinutes: item.prepMinutes,
      availability: item.available ? ("DISPONIBLE" as const) : ("INDISPONIBLE" as const),
      publicVisible: true,
      availabilityReason: item.availabilityReason ?? "",
      availabilityHistory: [],
      imagePath: item.photoUrl ?? "",
      galleryImagePaths: [],
      ingredients: [],
      allergens: item.allergens ? [item.allergens] : [],
      dietaryTags: [],
      origin: "local" as const,
      createdAt: timestamp,
      updatedAt: timestamp,
    })),
  );

  return { categories, items };
}
