import type { TenantRecord } from "../types/tenants.types";
import { getTenantRepository } from "./tenant-repository";
import { normalizeTenantSlug } from "./tenant-slug";

/**
 * Résout un restaurant depuis le slug d'URL.
 * Un slug invalide ou inconnu retourne null : l'appelant décide du 404.
 */
export async function resolveTenantBySlug(rawSlug: string): Promise<TenantRecord | null> {
  const slug = normalizeTenantSlug(rawSlug);
  if (slug === null) {
    return null;
  }
  return getTenantRepository().findBySlug(slug);
}
