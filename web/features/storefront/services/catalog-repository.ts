import { mapApiMenu, type ApiMenu } from "./api-catalog";
import { publicApiUrl } from "./public-api";
import type { CatalogSource } from "../types/catalog.types";

/**
 * Contrat du catalogue public.
 * La source est toujours scopée par le tenant résolu côté serveur :
 * aucun identifiant de restaurant ne vient du navigateur.
 */
export interface CatalogRepository {
  load(context: { tenantId: string; slug: string }): Promise<CatalogSource>;
}

let repository: CatalogRepository | null = null;

/** API uniquement : aucune donnée de démonstration n'est servie en silence. */
export function getCatalogRepository(): CatalogRepository {
  repository ??= {
    async load(context) {
      const response = await fetch(
        `${publicApiUrl()}/site/public/${encodeURIComponent(context.slug)}/menu`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        throw new Error("La carte publique est indisponible.");
      }
      return mapApiMenu((await response.json()) as ApiMenu);
    },
  };
  return repository;
}
