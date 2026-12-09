export type TenantRecord = {
  tenantId: string;
  slug: string;
  name: string;
  monogram: string;
  /** Établissement principal du tenant en V1. */
  mainEstablishmentId: string | null;
};
