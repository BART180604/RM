import {
  createDevSiteConfigRepository,
  devSiteConfigSeeds,
} from "./site-config-repository.dev";
import type { SiteConfigRepository } from "./site-config-repository";

let repository: SiteConfigRepository | null = null;

/**
 * Sélection de l'adaptateur.
 *
 * Tant que la tranche API verticale est bloquée par DEC-06 / l'ERD, l'aperçu
 * utilise l'adaptateur de développement en mémoire. Il sera remplacé par
 * l'adaptateur API (PostgreSQL) sans changer les appelants.
 */
export function getSiteConfigRepository(): SiteConfigRepository {
  repository ??= createDevSiteConfigRepository(devSiteConfigSeeds);
  return repository;
}
