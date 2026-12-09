export type ManagementSession = {
  userId: string;
  tenantIds: readonly string[];
};

/**
 * Aucune session de gestion n'est encore émise par le web : l'authentification
 * réelle dépend de la tranche API (DEC-06). L'aperçu privé du brouillon reste
 * donc fermé par défaut, et jamais accessible au public.
 */
export async function readManagementSession(): Promise<ManagementSession | null> {
  return null;
}

export function canManageTenant(
  session: ManagementSession | null,
  tenantId: string,
): boolean {
  return session !== null && session.tenantIds.includes(tenantId);
}
