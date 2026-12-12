/**
 * ADAPTATEUR DE DÉVELOPPEMENT.
 * Fixtures locales en attendant l'adaptateur API (DEC-06 / ERD).
 * Aucune donnée client réelle, aucune source de vérité en production.
 */
import type { TenantRecord } from "../types/tenants.types";
import type { TenantRepository } from "./tenant-repository";

export const devTenants: readonly TenantRecord[] = [
  {
    tenantId: "11111111-1111-4111-8111-111111111111",
    slug: "rive-dore",
    name: "Le Rive d'Or",
    monogram: "RD",
    mainEstablishmentId: "55555555-5555-4555-8555-555555555555",
  },
  {
    tenantId: "22222222-2222-4222-8222-222222222222",
    slug: "maquis-du-port",
    name: "Maquis du Port",
    monogram: "MP",
    mainEstablishmentId: "66666666-6666-4666-8666-666666666666",
  },
  {
    tenantId: "33333333-3333-4333-8333-333333333333",
    slug: "jardin-dor",
    name: "Le Jardin d'Or",
    monogram: "JD",
    mainEstablishmentId: "44444444-4444-4444-8444-444444444444",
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
