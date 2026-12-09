import type { SiteConfig, SiteConfigVersion } from "../types/site-config.types";

/**
 * Contrat de persistance du site public.
 * Toutes les méthodes sont scopées par tenant : l'identifiant vient de la
 * résolution serveur, jamais d'un paramètre fourni par le navigateur.
 *
 * V1 : un site par tenant (établissement principal dans le document).
 * Évolution : la clé deviendra (tenantId, establishmentId).
 */
export interface SiteConfigRepository {
  getDraft(tenantId: string): Promise<SiteConfigVersion | null>;
  getPublished(tenantId: string): Promise<SiteConfigVersion | null>;
  saveDraft(tenantId: string, config: SiteConfig, actorId: string): Promise<SiteConfigVersion>;
  publish(tenantId: string, actorId: string, note: string): Promise<SiteConfigVersion>;
  restore(tenantId: string, versionId: string, actorId: string): Promise<SiteConfigVersion>;
  listVersions(tenantId: string): Promise<SiteConfigVersion[]>;
}
