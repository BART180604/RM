import { assertXofAmount } from "@/shared/utils/formatPrice";
import type {
  CatalogAvailability,
  CatalogCategory,
  CatalogCategoryDraft,
  CatalogItem,
  CatalogItemDraft,
  CatalogMenu,
  CatalogMenuDraft,
  CatalogOptionGroup,
} from "../types/catalog.types";
import { primaryCatalogMenuId } from "../types/catalog.types";

export type MenuErrors = Partial<
  Record<"name" | "description" | "categoryId" | "unitPriceCents" | "prepMinutes" | "optionGroups", string>
>;

export type CategoryErrors = Partial<Record<"name" | "note", string>>;
export type MenuCardErrors = Partial<Record<"name", string>>;

export const maxOptionGroups = 8;
export const maxChoicesPerGroup = 12;
export const maxMenuPriceCents = 100_000_000;
export const maxPrepMinutes = 240;

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .trim();
}

function normalizeSearch(value: string): string {
  return normalizeName(value);
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

export function validateOptionGroups(groups: CatalogOptionGroup[]): string | null {
  if (groups.length > maxOptionGroups) {
    return `${maxOptionGroups} groupes d'options au maximum.`;
  }

  const labels = new Set<string>();
  for (const [index, group] of groups.entries()) {
    const label = group.label.trim();
    if (label.length < 2) {
      return `Le groupe n°${index + 1} doit avoir un nom d'au moins deux caractères.`;
    }
    const normalizedLabel = normalizeName(label);
    if (labels.has(normalizedLabel)) {
      return `Deux groupes portent le même nom : « ${label} ».`;
    }
    labels.add(normalizedLabel);

    if (group.choices.length === 0) {
      return `Le groupe « ${label} » n'a aucun choix.`;
    }
    if (group.choices.length > maxChoicesPerGroup) {
      return `Le groupe « ${label} » dépasse ${maxChoicesPerGroup} choix.`;
    }
    if (!Number.isInteger(group.minSelections) || group.minSelections < 0) {
      return `Le minimum de choix de « ${label} » doit être un entier positif.`;
    }
    if (!Number.isInteger(group.maxSelections) || group.maxSelections < 1) {
      return `Le maximum de choix de « ${label} » doit être au moins 1.`;
    }
    if (group.required && group.minSelections < 1) {
      return `Le groupe « ${label} » est obligatoire : le minimum doit être au moins 1.`;
    }
    if (group.minSelections > group.maxSelections) {
      return `Le minimum de « ${label} » dépasse son maximum.`;
    }
    if (group.maxSelections > group.choices.length) {
      return `Le groupe « ${label} » autorise plus de choix qu'il n'en propose.`;
    }

    const choiceLabels = new Set<string>();
    for (const choice of group.choices) {
      const choiceLabel = choice.label.trim();
      if (choiceLabel.length === 0) {
        return `Un choix du groupe « ${label} » n'a pas de nom.`;
      }
      const normalizedChoice = normalizeName(choiceLabel);
      if (choiceLabels.has(normalizedChoice)) {
        return `Deux choix de « ${label} » portent le même nom.`;
      }
      choiceLabels.add(normalizedChoice);
      if (!Number.isSafeInteger(choice.priceDeltaCents) || choice.priceDeltaCents < 0) {
        return `Le supplément de « ${choiceLabel} » doit être un entier positif ou nul.`;
      }
    }
  }

  return null;
}

export function validateMenuDraft(
  input: CatalogItemDraft,
  categories: CatalogCategory[],
  existing: CatalogItem[] = [],
  excludeId?: string,
): MenuErrors {
  const errors: MenuErrors = {};
  const name = input.name.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom de plat d'au moins deux caractères.";
  } else if (
    existing.some(
      (item) =>
        item.id !== excludeId &&
        item.categoryId === input.categoryId &&
        normalizeName(item.name) === normalizeName(name),
    )
  ) {
    errors.name = "Un plat porte déjà ce nom dans cette catégorie.";
  }
  if (input.description.trim().length > 280) {
    errors.description = "La description dépasse 280 caractères.";
  }

  const category = categories.find((entry) => entry.id === input.categoryId);
  if (!category) {
    errors.categoryId = "Choisissez une catégorie.";
  } else if (!category.active) {
    errors.categoryId = "Cette catégorie est fermée : choisissez une catégorie ouverte.";
  }

  if (
    !Number.isSafeInteger(input.unitPriceCents) ||
    input.unitPriceCents <= 0 ||
    input.unitPriceCents > maxMenuPriceCents
  ) {
    errors.unitPriceCents = "Le prix doit être un entier supérieur à zéro, en XOF sans décimale.";
  }

  if (
    !Number.isSafeInteger(input.prepMinutes) ||
    input.prepMinutes < 0 ||
    input.prepMinutes > maxPrepMinutes
  ) {
    errors.prepMinutes = `Le temps de préparation doit être un entier entre 0 et ${maxPrepMinutes} minutes.`;
  }

  const optionError = validateOptionGroups(input.optionGroups);
  if (optionError) {
    errors.optionGroups = optionError;
  }

  return errors;
}

export function assertValidMenuDraft(
  input: CatalogItemDraft,
  categories: CatalogCategory[],
  existing: CatalogItem[] = [],
  excludeId?: string,
): void {
  const errors = validateMenuDraft(input, categories, existing, excludeId);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }
}

export function validateCategoryDraft(
  input: CatalogCategoryDraft,
  existing: CatalogCategory[] = [],
  excludeId?: string,
): CategoryErrors {
  const errors: CategoryErrors = {};
  const name = input.name.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom de catégorie d'au moins deux caractères.";
  } else if (
    existing.some(
      (category) => category.id !== excludeId && normalizeName(category.name) === normalizeName(name),
    )
  ) {
    errors.name = "Cette catégorie existe déjà.";
  }
  if (input.note.trim().length > 160) {
    errors.note = "La note dépasse 160 caractères.";
  }

  return errors;
}

export function validateMenuCardDraft(input: CatalogMenuDraft, existing: CatalogMenu[] = []): MenuCardErrors {
  const errors: MenuCardErrors = {};
  const name = input.name.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom de carte d'au moins deux caractères.";
  } else if (name.length > 60) {
    errors.name = "Le nom de la carte ne peut pas dépasser 60 caractères.";
  } else if (existing.some((menu) => normalizeName(menu.name) === normalizeName(name))) {
    errors.name = "Une carte porte déjà ce nom.";
  }

  return errors;
}

export function createMenuCard(
  input: CatalogMenuDraft,
  { id, createdAt, existing = [] }: { id: string; createdAt: string; existing?: CatalogMenu[] },
): CatalogMenu {
  const errors = validateMenuCardDraft(input, existing);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }
  return {
    id,
    name: input.name.trim(),
    origin: "local",
    createdAt,
  };
}

export function assertValidCategoryDraft(
  input: CatalogCategoryDraft,
  existing: CatalogCategory[] = [],
  excludeId?: string,
): void {
  const errors = validateCategoryDraft(input, existing, excludeId);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }
}

function cloneOptionGroups(groups: CatalogOptionGroup[]): CatalogOptionGroup[] {
  return groups.map((group) => ({
    id: group.id,
    label: group.label.trim(),
    required: group.required,
    minSelections: group.minSelections,
    maxSelections: group.maxSelections,
    choices: group.choices.map((choice) => ({
      id: choice.id,
      label: choice.label.trim(),
      priceDeltaCents: choice.priceDeltaCents,
    })),
  }));
}

function normalizeCatalogList(values: string[] | undefined): string[] {
  return (values ?? []).map((value) => value.trim()).filter(Boolean);
}

export function createCategory(
  input: CatalogCategoryDraft,
  {
    id,
    createdAt,
    existing = [],
    menuId = primaryCatalogMenuId,
  }: { id: string; createdAt: string; existing?: CatalogCategory[]; menuId?: string },
): CatalogCategory {
  assertValidCategoryDraft(input, existing);
  const position = existing.reduce((max, category) => Math.max(max, category.position), 0) + 1;
  return {
    id,
    menuId,
    name: input.name.trim(),
    position,
    active: true,
    note: input.note.trim(),
    closures: [],
    origin: "local",
    createdAt,
  };
}

export function updateCategory(
  category: CatalogCategory,
  input: CatalogCategoryDraft,
  existing: CatalogCategory[] = [],
): CatalogCategory {
  assertValidCategoryDraft(input, existing, category.id);
  return {
    ...category,
    name: input.name.trim(),
    note: input.note.trim(),
  };
}

export function createMenuItem(
  input: CatalogItemDraft,
  {
    id,
    createdAt,
    categories,
    existing = [],
  }: { id: string; createdAt: string; categories: CatalogCategory[]; existing?: CatalogItem[] },
): CatalogItem {
  assertValidMenuDraft(input, categories, existing);
  return {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    categoryId: input.categoryId,
    unitPriceCents: input.unitPriceCents,
    currency: "XOF",
    optionGroups: cloneOptionGroups(input.optionGroups),
    prepMinutes: input.prepMinutes,
    availability: "DISPONIBLE",
    publicVisible: input.publicVisible !== false,
    availabilityReason: "",
    availabilityHistory: [
      {
        at: createdAt,
        availability: "DISPONIBLE",
        reason: "Mise au catalogue local.",
        author: "Propriétaire",
      },
    ],
    imagePath: input.imagePath.trim(),
    galleryImagePaths: (input.galleryImagePaths ?? []).map((path) => path.trim()).filter(Boolean),
    ingredients: normalizeCatalogList(input.ingredients),
    allergens: normalizeCatalogList(input.allergens),
    dietaryTags: normalizeCatalogList(input.dietaryTags),
    origin: "local",
    createdAt,
    updatedAt: createdAt,
  };
}

export function updateMenuItem(
  item: CatalogItem,
  input: CatalogItemDraft,
  {
    categories,
    existing = [],
    updatedAt,
  }: { categories: CatalogCategory[]; existing?: CatalogItem[]; updatedAt: string },
): CatalogItem {
  assertValidMenuDraft(input, categories, existing, item.id);
  assertXofAmount(input.unitPriceCents, item.currency);
  return {
    ...item,
    name: input.name.trim(),
    description: input.description.trim(),
    categoryId: input.categoryId,
    unitPriceCents: input.unitPriceCents,
    optionGroups: cloneOptionGroups(input.optionGroups),
    prepMinutes: input.prepMinutes,
    publicVisible: input.publicVisible !== false,
    imagePath: input.imagePath.trim(),
    galleryImagePaths: (input.galleryImagePaths ?? []).map((path) => path.trim()).filter(Boolean),
    ingredients: normalizeCatalogList(input.ingredients),
    allergens: normalizeCatalogList(input.allergens),
    dietaryTags: normalizeCatalogList(input.dietaryTags),
    updatedAt,
  };
}

export function menuItemToDraft(item: CatalogItem): CatalogItemDraft {
  return {
    name: item.name,
    publicVisible: item.publicVisible !== false,
    description: item.description,
    categoryId: item.categoryId,
    unitPriceCents: item.unitPriceCents,
    prepMinutes: item.prepMinutes,
    imagePath: item.imagePath,
    galleryImagePaths: item.galleryImagePaths ?? [],
    ingredients: item.ingredients ?? [],
    allergens: item.allergens ?? [],
    dietaryTags: item.dietaryTags ?? [],
    optionGroups: cloneOptionGroups(item.optionGroups),
  };
}

export function validateAvailabilityChange(
  item: CatalogItem,
  availability: CatalogAvailability,
  reason: string,
): string {
  const label = availability === "DISPONIBLE" ? "disponible" : "indisponible";
  if (item.availability === availability) {
    throw new Error(`Ce plat est déjà ${label}.`);
  }
  const trimmed = reason.trim();
  if (availability === "INDISPONIBLE" && trimmed.length < 3) {
    throw new Error("Indiquez un motif d'au moins trois caractères avant de rendre le plat indisponible.");
  }
  return trimmed;
}

export function setItemAvailability(
  item: CatalogItem,
  {
    availability,
    reason,
    author,
    at,
  }: { availability: CatalogAvailability; reason: string; author: string; at: string },
): CatalogItem {
  const trimmed = validateAvailabilityChange(item, availability, reason);
  assertXofAmount(item.unitPriceCents, item.currency);
  const finalReason = trimmed.length > 0 ? trimmed : "Remise en service décidée par l'exploitant.";
  return {
    ...item,
    availability,
    availabilityReason: availability === "INDISPONIBLE" ? finalReason : "",
    availabilityHistory: [
      ...item.availabilityHistory,
      {
        at,
        availability,
        reason: finalReason,
        author: author.trim() || "Propriétaire",
      },
    ],
    updatedAt: at,
  };
}

export function availabilityLabel(availability: CatalogAvailability): string {
  return availability === "DISPONIBLE" ? "Disponible" : "Indisponible";
}

export function availabilityTone(availability: CatalogAvailability): "success" | "danger" {
  return availability === "DISPONIBLE" ? "success" : "danger";
}

export function sortCategories(categories: CatalogCategory[]): CatalogCategory[] {
  return [...categories].sort((left, right) => {
    if (left.position !== right.position) {
      return left.position - right.position;
    }
    return left.name.localeCompare(right.name, "fr-FR");
  });
}

export function reorderCategory(
  categories: CatalogCategory[],
  id: string,
  direction: "up" | "down",
): CatalogCategory[] {
  const ordered = sortCategories(categories);
  const index = ordered.findIndex((category) => category.id === id);
  if (index === -1) {
    throw new Error("Catégorie introuvable.");
  }
  const target = direction === "up" ? index - 1 : index + 1;
  if (target >= 0 && target < ordered.length) {
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  }
  return ordered.map((category, position) => ({ ...category, position: position + 1 }));
}

export function closeCategory(
  categories: CatalogCategory[],
  items: CatalogItem[],
  id: string,
  { at, reason, author }: { at: string; reason: string; author: string },
): CatalogCategory[] {
  const category = categories.find((entry) => entry.id === id);
  if (!category) {
    throw new Error("Catégorie introuvable.");
  }
  if (!category.active) {
    throw new Error("Cette catégorie est déjà fermée.");
  }
  if (categories.filter((entry) => entry.active).length <= 1) {
    throw new Error("Impossible de fermer la dernière catégorie ouverte.");
  }
  const trimmed = reason.trim();
  if (trimmed.length < 3) {
    throw new Error("Indiquez un motif de fermeture d'au moins trois caractères.");
  }
  const activeItems = items.filter(
    (item) => item.categoryId === id && item.availability === "DISPONIBLE",
  );
  if (activeItems.length > 0) {
    throw new Error(
      `Rendez indisponibles ou déplacez ${activeItems.length} plat${activeItems.length > 1 ? "s" : ""} encore disponible${activeItems.length > 1 ? "s" : ""} avant de fermer cette catégorie.`,
    );
  }
  return categories.map((entry) =>
    entry.id === id
      ? {
          ...entry,
          active: false,
          closures: [
            ...entry.closures,
            { at, reason: trimmed, author: author.trim() || "Propriétaire" },
          ],
        }
      : entry,
  );
}

export function reopenCategory(categories: CatalogCategory[], id: string): CatalogCategory[] {
  const category = categories.find((entry) => entry.id === id);
  if (!category) {
    throw new Error("Catégorie introuvable.");
  }
  if (category.active) {
    return categories;
  }
  return categories.map((entry) => (entry.id === id ? { ...entry, active: true } : entry));
}

export function mergeMenuItems(local: CatalogItem[], demo: CatalogItem[]): CatalogItem[] {
  const localIds = new Set(local.map((item) => item.id));
  return [...local, ...demo.filter((item) => !localIds.has(item.id))];
}

export function mergeCategories(local: CatalogCategory[], demo: CatalogCategory[]): CatalogCategory[] {
  const localIds = new Set(local.map((category) => category.id));
  return [...local, ...demo.filter((category) => !localIds.has(category.id))];
}

export function mergeMenuCards(local: CatalogMenu[], demo: CatalogMenu[]): CatalogMenu[] {
  const localIds = new Set(local.map((menu) => menu.id));
  return [...local, ...demo.filter((menu) => !localIds.has(menu.id))];
}

export function itemsForMenu(
  items: CatalogItem[],
  categories: CatalogCategory[],
  menuId: string,
): CatalogItem[] {
  const menuCategoryIds = new Set(
    categories.filter((category) => category.menuId === menuId).map((category) => category.id),
  );
  return items.filter((item) => menuCategoryIds.has(item.categoryId));
}

export function searchMenuItems(
  items: CatalogItem[],
  query: string,
  filters: { categoryId?: string; availability?: CatalogAvailability } = {},
): CatalogItem[] {
  const needle = normalizeSearch(query);
  return items.filter((item) => {
    if (filters.categoryId && item.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.availability && item.availability !== filters.availability) {
      return false;
    }
    if (needle.length === 0) {
      return true;
    }
    return normalizeSearch(`${item.name} ${item.description}`).includes(needle);
  });
}

export function sortMenuItems(items: CatalogItem[], categories: CatalogCategory[]): CatalogItem[] {
  const positions = new Map(categories.map((category) => [category.id, category.position]));
  return [...items].sort((left, right) => {
    const leftPosition = positions.get(left.categoryId) ?? Number.MAX_SAFE_INTEGER;
    const rightPosition = positions.get(right.categoryId) ?? Number.MAX_SAFE_INTEGER;
    if (leftPosition !== rightPosition) {
      return leftPosition - rightPosition;
    }
    return left.name.localeCompare(right.name, "fr-FR");
  });
}

export function optionChoiceCount(item: CatalogItem): number {
  return item.optionGroups.reduce((total, group) => total + group.choices.length, 0);
}

export function formatPrepMinutes(minutes: number): string {
  if (minutes <= 0) {
    return "Service immédiat";
  }
  return `${minutes} min`;
}

export function menuItemStats(items: CatalogItem[]): {
  total: number;
  available: number;
  unavailable: number;
} {
  const available = items.filter((item) => item.availability === "DISPONIBLE").length;
  return {
    total: items.length,
    available,
    unavailable: items.length - available,
  };
}
