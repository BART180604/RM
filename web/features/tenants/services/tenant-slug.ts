const reservedSlugs = new Set([
  "r",
  "api",
  "app",
  "admin",
  "www",
  "auth",
  "static",
  "health",
  "docs",
  "support",
  "system",
  "menu",
  "connexion",
  "parametres",
  "onboarding",
]);

export const tenantSlugMinLength = 3;
export const tenantSlugMaxLength = 60;

/**
 * Normalise un slug d'URL `/r/[slug]` : minuscules, ASCII, tirets.
 * Retourne null si le slug est vide, trop long ou réservé.
 */
export function normalizeTenantSlug(raw: string): string | null {
  const slug = raw
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (slug.length < tenantSlugMinLength || slug.length > tenantSlugMaxLength) {
    return null;
  }
  if (reservedSlugs.has(slug)) {
    return null;
  }
  return slug;
}

export function isReservedTenantSlug(slug: string): boolean {
  return reservedSlugs.has(slug);
}
