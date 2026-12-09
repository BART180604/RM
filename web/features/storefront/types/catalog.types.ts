import type {
  CatalogCategory,
  CatalogItem,
  CatalogOptionGroup,
} from "../../catalog/types/catalog.types";
import type { Money } from "./money.types";

/**
 * Vue publique d'un plat : uniquement ce qu'un client peut voir.
 * Les identifiants internes d'auteur, d'historique ou de stock n'y entrent pas.
 */
export type PublicCatalogItem = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: Money;
  prepMinutes: number;
  available: boolean;
  imagePath: string | null;
  gallery: readonly string[];
  ingredients: readonly string[];
  allergens: readonly string[];
  dietaryTags: readonly string[];
  optionGroups: readonly CatalogOptionGroup[];
};

export type PublicCategory = {
  id: string;
  name: string;
  note: string;
  items: readonly PublicCatalogItem[];
};

export type PublicCatalog = {
  categories: readonly PublicCategory[];
  itemCount: number;
  availableCount: number;
};

export type CatalogSource = {
  categories: readonly CatalogCategory[];
  items: readonly CatalogItem[];
};
