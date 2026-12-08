export const featuredMenuStorageKey = "restaumanager.menu-featured.v1";
export const featuredMenuUpdatedEvent = "restaumanager:menu-featured-updated";

export function parseFeaturedIds(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function readFeaturedIds(): string[] {
  try {
    return parseFeaturedIds(window.localStorage.getItem(featuredMenuStorageKey));
  } catch {
    return [];
  }
}

export function toggleFeaturedId(id: string): string[] {
  const current = readFeaturedIds();
  const next = current.includes(id)
    ? current.filter((value) => value !== id)
    : [id, ...current];
  try {
    window.localStorage.setItem(featuredMenuStorageKey, JSON.stringify(next));
    window.dispatchEvent(new Event(featuredMenuUpdatedEvent));
  } catch {
    // Stockage indisponible : la vitrine garde sa sélection automatique.
  }
  return next;
}
