import { fail } from '../../shared/errors/app-error'
import type {
  CatalogContext,
  CategoryClosure,
  CategoryClosureInput,
  CategoryState,
  CreateProductInput,
  ModifierGroupDraft,
  ModifierGroupInput,
  ProductAvailabilityChange,
  ProductAvailabilityChangeInput,
  ProductAvailabilityState,
  ProductCategoryState,
  ProductDraft
} from './catalog.types'

const MAX_PREP_TIME_MINUTES = 240

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw fail.validation(`${label} invalide`)
  }
}

function normalizeName(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizeReason(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length === 0 ? null : trimmed
}

function assertReason(value: string | undefined, label: string): string {
  const reason = normalizeReason(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function buildModifierGroups(groups: readonly ModifierGroupInput[]): ModifierGroupDraft[] {
  if (groups.length > 10) {
    throw fail.validation('Trop de groupes d\'options')
  }
  const seenGroups = new Set<string>()
  return groups.map((group) => {
    const groupName = group.name.trim()
    if (groupName.length === 0) {
      throw fail.validation('Nom de groupe d\'options requis')
    }
    const normalizedGroup = normalizeName(groupName)
    if (seenGroups.has(normalizedGroup)) {
      throw fail.conflict('Groupe d\'options en double')
    }
    seenGroups.add(normalizedGroup)

    assertNonNegativeInteger(group.minSelections, 'Minimum de sélections')
    assertPositiveInteger(group.maxSelections, 'Maximum de sélections')
    if (group.minSelections > group.maxSelections) {
      throw fail.validation('Le minimum de sélections dépasse le maximum')
    }
    if (group.maxSelections > group.options.length) {
      throw fail.validation('Le maximum de sélections dépasse le nombre d\'options')
    }
    if (group.isRequired && group.minSelections < 1) {
      throw fail.validation('Un groupe obligatoire exige au moins une sélection')
    }
    if (group.options.length === 0) {
      throw fail.validation('Un groupe d\'options doit contenir au moins une option')
    }

    const seenOptions = new Set<string>()
    const options = group.options.map((option) => {
      const optionName = option.name.trim()
      if (optionName.length === 0) {
        throw fail.validation('Nom d\'option requis')
      }
      const normalizedOption = normalizeName(optionName)
      if (seenOptions.has(normalizedOption)) {
        throw fail.conflict('Option en double dans un groupe')
      }
      seenOptions.add(normalizedOption)
      if (!Number.isSafeInteger(option.priceDeltaCents)) {
        throw fail.validation('Supplément d\'option invalide')
      }
      return { name: optionName, priceDeltaCents: option.priceDeltaCents }
    })

    return {
      name: groupName,
      isRequired: group.isRequired,
      minSelections: group.minSelections,
      maxSelections: group.maxSelections,
      options
    }
  })
}

export function assertUniqueCategoryName(name: string, existingNames: readonly string[]): void {
  const normalized = normalizeName(name)
  if (existingNames.some((existing) => normalizeName(existing) === normalized)) {
    throw fail.conflict('Une catégorie porte déjà ce nom')
  }
}

export function buildCategoryDraft(
  input: { name: string; sortOrder?: number },
  context: CatalogContext,
  now = new Date()
) {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le catalogue')
  }
  const name = input.name.trim()
  if (name.length === 0) {
    throw fail.validation('Nom de catégorie requis')
  }
  const sortOrder = input.sortOrder ?? 0
  assertNonNegativeInteger(sortOrder, 'Ordre de catégorie')
  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    name,
    sortOrder,
    isOpen: true as const,
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function assertUniqueProductName(name: string, existingNames: readonly string[]): void {
  const normalized = normalizeName(name)
  if (existingNames.some((existing) => normalizeName(existing) === normalized)) {
    throw fail.conflict('Un plat porte déjà ce nom')
  }
}

export function buildProductDraft(
  input: CreateProductInput,
  context: CatalogContext,
  now = new Date()
): ProductDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le catalogue')
  }
  const name = input.name.trim()
  if (name.length === 0) {
    throw fail.validation('Nom du plat requis')
  }
  assertNonNegativeInteger(input.priceCents, 'Prix')
  if (input.costCents !== undefined) {
    assertNonNegativeInteger(input.costCents, 'Coût')
  }
  if (input.prepTimeMinutes !== undefined) {
    assertNonNegativeInteger(input.prepTimeMinutes, 'Temps de préparation')
    if (input.prepTimeMinutes > MAX_PREP_TIME_MINUTES) {
      throw fail.validation('Temps de préparation trop élevé')
    }
  }

  const modifierGroups = buildModifierGroups(input.modifierGroups)
  for (const group of modifierGroups) {
    for (const option of group.options) {
      if (input.priceCents + option.priceDeltaCents < 0) {
        throw fail.validation('Une option rendrait le prix du plat négatif')
      }
    }
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    categoryId: input.categoryId,
    name,
    description: input.description?.trim() ?? null,
    photoUrl: input.photoUrl?.trim() ?? null,
    priceCents: input.priceCents,
    costCents: input.costCents ?? null,
    prepTimeMinutes: input.prepTimeMinutes ?? null,
    allergens: input.allergens?.trim() ?? null,
    isAvailable: true,
    disabledReason: null,
    modifierGroups,
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function applyAvailabilityChange(
  product: ProductAvailabilityState,
  input: ProductAvailabilityChangeInput,
  actorId: string,
  now = new Date()
): ProductAvailabilityChange {
  if (product.isAvailable === input.isAvailable) {
    throw fail.conflict('Le plat est déjà dans cet état de disponibilité')
  }
  const reason = input.isAvailable
    ? normalizeReason(input.reason)
    : assertReason(input.reason, 'Indisponibilité')
  if (reason !== null && reason.length < 3) {
    throw fail.validation('Motif de disponibilité trop court')
  }

  return {
    productId: product.productId,
    previousAvailability: product.isAvailable,
    isAvailable: input.isAvailable,
    reason,
    actorId,
    changedAt: now
  }
}

export function buildCategoryClosure(
  categoryId: string,
  categories: readonly CategoryState[],
  products: readonly ProductCategoryState[],
  input: CategoryClosureInput,
  actorId: string,
  now = new Date()
): CategoryClosure {
  const category = categories.find((candidate) => candidate.id === categoryId)
  if (!category) {
    throw fail.notFound('Catégorie introuvable')
  }
  if (!category.isOpen) {
    throw fail.conflict('La catégorie est déjà fermée')
  }
  const reason = assertReason(input.reason, 'Fermeture de catégorie')

  const openCategories = categories.filter((candidate) => candidate.isOpen)
  if (openCategories.length <= 1) {
    throw fail.conflict('Impossible de fermer la dernière catégorie ouverte')
  }
  if (products.some((product) => product.categoryId === categoryId && product.isAvailable)) {
    throw fail.conflict('Des plats disponibles sont encore rattachés à cette catégorie')
  }

  return {
    categoryId,
    reason,
    actorId,
    closedAt: now
  }
}
