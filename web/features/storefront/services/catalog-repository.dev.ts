/**
 * ADAPTATEUR DE DÉVELOPPEMENT.
 * Réutilise la carte de démonstration du module catalogue pour éviter une
 * seconde jeux de fixtures. Aucune donnée client réelle, aucune source de
 * vérité en production : l'adaptateur API prendra le relais (DEC-06).
 */
import {
  demoMenuCategories,
  demoMenuItems,
} from "../../catalog/services/demo-menu";
import {
  jardinCategories,
  jardinItems,
} from "./demo-catalog-jardin-dor";
import type { CatalogSource } from "../types/catalog.types";
import type { CatalogRepository } from "./catalog-repository";

const catalogs: Record<string, CatalogSource> = {
  "11111111-1111-4111-8111-111111111111": {
    categories: demoMenuCategories,
    items: demoMenuItems,
  },
  "22222222-2222-4222-8222-222222222222": {
    categories: demoMenuCategories,
    items: demoMenuItems.filter((item) => item.categoryId === "cat-boissons"),
  },
  "33333333-3333-4333-8333-333333333333": {
    categories: jardinCategories,
    items: jardinItems,
  },
};

export function createDevCatalogRepository(
  sources: Record<string, CatalogSource> = catalogs,
): CatalogRepository {
  return {
    async load({ tenantId }) {
      const source = sources[tenantId];
      if (!source) {
        return { categories: [], items: [] };
      }
      return { categories: [...source.categories], items: [...source.items] };
    },
  };
}
