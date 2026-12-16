export interface ModifierOptionInput {
  name: string
  priceDeltaCents: number
}

export interface ModifierGroupInput {
  name: string
  isRequired: boolean
  minSelections: number
  maxSelections: number
  options: readonly ModifierOptionInput[]
}

export interface CreateProductInput {
  categoryId: string
  name: string
  description?: string
  photoUrl?: string
  priceCents: number
  costCents?: number
  prepTimeMinutes?: number
  allergens?: string
  modifierGroups: readonly ModifierGroupInput[]
}

export interface CatalogContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface ModifierOptionDraft {
  name: string
  priceDeltaCents: number
}

export interface ModifierGroupDraft {
  name: string
  isRequired: boolean
  minSelections: number
  maxSelections: number
  options: readonly ModifierOptionDraft[]
}

export interface ProductDraft {
  tenantId: string
  establishmentId: string
  categoryId: string
  name: string
  description: string | null
  photoUrl: string | null
  priceCents: number
  costCents: number | null
  prepTimeMinutes: number | null
  allergens: string | null
  isAvailable: true
  disabledReason: null
  modifierGroups: readonly ModifierGroupDraft[]
  createdByUserId: string
  createdAt: Date
}

export interface ProductAvailabilityChangeInput {
  isAvailable: boolean
  reason?: string
}

export interface ProductAvailabilityState {
  productId: string
  isAvailable: boolean
  disabledReason: string | null
}

export interface ProductAvailabilityChange {
  productId: string
  previousAvailability: boolean
  isAvailable: boolean
  reason: string | null
  actorId: string
  changedAt: Date
}

export interface CategoryState {
  id: string
  name: string
  isOpen: boolean
}

export interface ProductCategoryState {
  categoryId: string
  isAvailable: boolean
}

export interface CategoryClosureInput {
  reason: string
}

export interface CategoryClosure {
  categoryId: string
  reason: string
  actorId: string
  closedAt: Date
}

export interface CreateCategoryInput {
  name: string
  sortOrder?: number
}

export interface CategoryDraft {
  tenantId: string
  establishmentId: string
  name: string
  sortOrder: number
  isOpen: true
  createdByUserId: string
  createdAt: Date
}

export interface CatalogPersistencePort {
  createCategory(draft: CategoryDraft): Promise<{ id: string }>
  createProduct(draft: ProductDraft): Promise<{ id: string }>
}
