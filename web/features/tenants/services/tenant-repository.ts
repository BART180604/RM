import type { TenantRecord } from "../types/tenants.types";
import { createDevTenantRepository } from "./tenant-repository.dev";

/**
 * Contrat de résolution des restaurants.
 * L'identifiant du tenant vient toujours de cette résolution serveur
 * (slug d'URL aujourd'hui, host plus tard), jamais du navigateur.
 */
export interface TenantRepository {
  findBySlug(slug: string): Promise<TenantRecord | null>;
  findById(tenantId: string): Promise<TenantRecord | null>;
}

let repository: TenantRepository | null = null;

/**
 * Tant que la tranche API verticale est bloquée (DEC-06), la résolution
 * utilise les fixtures de développement. Aucune donnée réelle n'y figure.
 */
export function getTenantRepository(): TenantRepository {
  repository ??= createDevTenantRepository();
  return repository;
}
