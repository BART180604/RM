/**
 * ADAPTATEUR DE DÉVELOPPEMENT.
 * Fixtures locales en attendant l'adaptateur API (DEC-06 / ERD).
 * Aucune donnée client réelle, aucune source de vérité en production.
 */
import type { TenantRecord } from "../types/tenants.types";
import type { TenantRepository } from "./tenant-repository";

export const devTenants: readonly TenantRecord[] = [
  {
    tenantId: "tenant-rive-dore",
    slug: "rive-dore",
    name: "Le Rive d'Or",
    monogram: "RD",
    mainEstablishmentId: "etab-rive-dore",
  },
  {
    tenantId: "tenant-maquis-port",
    slug: "maquis-du-port",
    name: "Maquis du Port",
    monogram: "MP",
    mainEstablishmentId: "etab-maquis-port",
  },
  {
    tenantId: "tenant-jardin-dor",
    slug: "jardin-dor",
    name: "Le Jardin d'Or",
    monogram: "JD",
    mainEstablishmentId: "etab-jardin-dor",
  },
];

export function createDevTenantRepository(
  tenants: readonly TenantRecord[] = devTenants,
): TenantRepository {
  return {
    async findBySlug(slug) {
      return tenants.find((tenant) => tenant.slug === slug) ?? null;
    },
    async findById(tenantId) {
      return tenants.find((tenant) => tenant.tenantId === tenantId) ?? null;
    },
  };
}
