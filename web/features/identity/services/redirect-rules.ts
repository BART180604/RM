/**
 * Seules les destinations internes sont acceptées après connexion :
 * jamais une URL absolue, un domaine externe ou un chemin protocol-relative.
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/tableau-de-bord",
): string {
  if (!value) {
    return fallback;
  }
  const trimmed = value.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}
