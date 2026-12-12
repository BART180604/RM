export type CurrencyCode = "XOF";

export type CatalogOrigin = "demo" | "local";

export type CatalogAvailability = "DISPONIBLE" | "INDISPONIBLE";

export const primaryCatalogMenuId = "menu-principal";

export type CatalogMenu = {
  id: string;
  name: string;
  origin: CatalogOrigin;
  createdAt: string;
};

export type CatalogMenuDraft = {
  name: string;
};

export type CatalogOptionChoice = {
  id: string;
  label: string;
  priceDeltaCents: number;
};

export type CatalogOptionGroup = {
  id: string;
  label: string;
  required: boolean;
  minSelections: number;
  maxSelections: number;
  choices: CatalogOptionChoice[];
};

export type CatalogAvailabilityEntry = {
  at: string;
  availability: CatalogAvailability;
  reason: string;
  author: string;
};

export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  unitPriceCents: number;
  currency: CurrencyCode;
  optionGroups: CatalogOptionGroup[];
  prepMinutes: number;
  availability: CatalogAvailability;
  /** Absent sur les anciennes saisies = visible. */
  publicVisible?: boolean;
  availabilityReason: string;
  availabilityHistory: CatalogAvailabilityEntry[];
  imagePath: string;
  galleryImagePaths?: string[];
  ingredients?: string[];
  allergens?: string[];
  dietaryTags?: string[];
  origin: CatalogOrigin;
  createdAt: string;
  updatedAt: string;
};

export type CatalogCategoryClosure = {
  at: string;
  reason: string;
  author: string;
};

export type CatalogCategory = {
  id: string;
  menuId: string;
  name: string;
  position: number;
  active: boolean;
  note: string;
  closures: CatalogCategoryClosure[];
  origin: CatalogOrigin;
  createdAt: string;
};

export type CatalogItemDraft = {
  name: string;
  description: string;
  categoryId: string;
  unitPriceCents: number;
  prepMinutes: number;
  imagePath: string;
  galleryImagePaths?: string[];
  ingredients?: string[];
  allergens?: string[];
  dietaryTags?: string[];
  publicVisible: boolean;
  optionGroups: CatalogOptionGroup[];
};

export type CatalogCategoryDraft = {
  name: string;
  note: string;
};
