import { createDevCatalogRepository } from "./catalog-repository.dev";
import type { CatalogSource } from "../types/catalog.types";

/**
 * Contrat du catalogue public.
 * La source est toujours scopée par le tenant résolu côté serveur :
 * aucun identifiant de restaurant ne vient du navigateur.
 */
export interface CatalogRepository {
  load(tenantId: string): Promise<CatalogSource>;
}

let repository: CatalogRepository | null = null;

/**
 * Tant que la tranche API verticale est bloquée (DEC-06), le storefront lit
 * l'adaptateur de développement. Il sera remplacé par l'adaptateur API.
 */
export function getCatalogRepository(): CatalogRepository {
  repository ??= createDevCatalogRepository();
  return repository;
}
