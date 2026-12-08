import type { NavItem, NavSection } from "./navigation";

export type NavigationResultGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

export function normalizeNavigationQuery(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matches(item: NavItem, normalizedQuery: string): boolean {
  if (normalizedQuery.length === 0) {
    return true;
  }
  const haystack = normalizeNavigationQuery(
    [item.label, item.description, item.href, ...(item.keywords ?? [])].join(" "),
  );
  return normalizedQuery.split(/\s+/).every((token) => haystack.includes(token));
}

/**
 * Filtre les écrans par mots (sans accents, chaque mot doit apparaître).
 * Requête vide : les écrans récents d'abord, puis les sections complètes,
 * chaque écran n'apparaissant qu'une fois.
 */
export function searchNavigation(
  sections: readonly NavSection[],
  query: string,
  recentHrefs: readonly string[] = [],
): NavigationResultGroup[] {
  const normalizedQuery = normalizeNavigationQuery(query);
  const groups: NavigationResultGroup[] = [];
  const seen = new Set<string>();

  if (normalizedQuery.length === 0 && recentHrefs.length > 0) {
    const allItems = sections.flatMap((section) => section.items);
    const recentItems = recentHrefs
      .map((href) => allItems.find((item) => item.href === href))
      .filter((item): item is NavItem => item !== undefined)
      .filter((item) => {
        if (seen.has(item.href)) return false;
        seen.add(item.href);
        return true;
      });
    if (recentItems.length > 0) {
      groups.push({ id: "recent", label: "Récents", items: recentItems });
    }
  }

  for (const section of sections) {
    const items = section.items.filter(
      (item) => !seen.has(item.href) && matches(item, normalizedQuery),
    );
    if (items.length > 0) {
      items.forEach((item) => seen.add(item.href));
      groups.push({ id: section.id, label: section.label, items });
    }
  }

  return groups;
}

export function flattenNavigationResults(
  groups: readonly NavigationResultGroup[],
): NavItem[] {
  return groups.flatMap((group) => group.items);
}
