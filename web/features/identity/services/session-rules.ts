/** Règles pures de la session web, sans dépendance à Next. */

/** V1 : un site par tenant, donc la session doit porter exactement ce tenant. */
export function canManageTenant(
  session: { tenantId: string } | null,
  tenantId: string,
): boolean {
  return session !== null && session.tenantId === tenantId;
}
