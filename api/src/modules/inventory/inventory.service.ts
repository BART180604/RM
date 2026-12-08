import { fail } from '../../shared/errors/app-error'
import type {
  InventoryContext,
  PhysicalCountInput,
  PhysicalCountResult,
  RecipeCost,
  RecipeLineInput,
  StockMovementDraft,
  StockMovementInput
} from './inventory.types'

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

function normalizeText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length === 0 ? null : trimmed
}

function assertReason(value: string | undefined, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function requiresReason(input: StockMovementInput): boolean {
  return input.type === 'LOSS' || input.type === 'ADJUSTMENT' || input.type === 'INVENTORY'
}

function signedQuantityFor(type: StockMovementInput['type'], quantity: number): number {
  if (type === 'CONSUMPTION' || type === 'LOSS') {
    return -quantity
  }
  return quantity
}

export function buildStockMovement(
  input: StockMovementInput,
  context: InventoryContext,
  now = new Date()
): StockMovementDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le mouvement de stock')
  }
  if (!Number.isSafeInteger(input.quantity) || input.quantity === 0) {
    throw fail.validation('Quantité de mouvement invalide')
  }
  if (input.type !== 'ADJUSTMENT' && input.type !== 'INVENTORY' && input.quantity < 0) {
    throw fail.validation('La quantité doit être positive pour ce type de mouvement')
  }
  const reason = normalizeText(input.reason)
  if (requiresReason(input) && (reason === null || reason.length < 3)) {
    throw fail.validation('Ce mouvement de stock exige un motif (3 caractères minimum)')
  }
  if (reason !== null && reason.length < 3) {
    throw fail.validation('Motif de mouvement trop court')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    ingredientId: input.ingredientId,
    type: input.type,
    signedQuantity: signedQuantityFor(input.type, input.quantity),
    reason,
    reference: normalizeText(input.reference),
    source: 'MANUAL',
    correctsMovementId: null,
    actorId: context.userId,
    createdAt: now
  }
}

export function buildCompensatingMovement(
  movement: StockMovementDraft & { id: string },
  reason: string,
  actorId: string,
  now = new Date()
): StockMovementDraft {
  if (movement.signedQuantity === 0) {
    throw fail.validation('Un mouvement nul ne peut pas être corrigé')
  }
  const { id, ...base } = movement
  return {
    ...base,
    type: 'ADJUSTMENT',
    signedQuantity: -movement.signedQuantity,
    reason: assertReason(reason, 'Contre-écriture de stock'),
    source: 'MANUAL',
    correctsMovementId: id,
    actorId,
    createdAt: now
  }
}

export function applyStockMovement(
  currentQuantity: number,
  movement: Pick<StockMovementDraft, 'signedQuantity'>
): number {
  assertNonNegativeInteger(currentQuantity, 'Stock courant')
  if (!Number.isSafeInteger(movement.signedQuantity) || movement.signedQuantity === 0) {
    throw fail.validation('Quantité de mouvement invalide')
  }
  const nextQuantity = currentQuantity + movement.signedQuantity
  if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 0) {
    throw fail.validation('Le mouvement rendrait le stock négatif')
  }
  return nextQuantity
}

export function buildPhysicalCount(
  input: PhysicalCountInput,
  context: InventoryContext,
  now = new Date()
): PhysicalCountResult {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le comptage physique')
  }
  assertNonNegativeInteger(input.theoreticalQuantity, 'Quantité théorique')
  assertNonNegativeInteger(input.countedQuantity, 'Quantité comptée')

  const varianceQuantity = input.countedQuantity - input.theoreticalQuantity
  if (varianceQuantity === 0) {
    return { movement: null, varianceQuantity: 0, estimated: true }
  }

  const movement = buildStockMovement(
    {
      ingredientId: input.ingredientId,
      type: 'INVENTORY',
      quantity: varianceQuantity,
      reason: input.reason
    },
    context,
    now
  )

  return {
    movement: { ...movement, source: 'PHYSICAL_COUNT' },
    varianceQuantity,
    estimated: true
  }
}

export function computeRecipeCost(
  lines: readonly RecipeLineInput[],
  yieldQuantity: number
): RecipeCost {
  assertPositiveInteger(yieldQuantity, 'Rendement de la recette')
  if (lines.length === 0) {
    throw fail.validation('Une recette doit contenir au moins un ingrédient')
  }

  let totalCostCents = 0
  for (const line of lines) {
    assertPositiveInteger(line.quantity, 'Quantité d\'ingrédient')
    assertNonNegativeInteger(line.costPerUnitCents, 'Coût unitaire')
    const lineCost = line.quantity * line.costPerUnitCents
    if (!Number.isSafeInteger(lineCost)) {
      throw fail.validation('Coût de recette hors limites')
    }
    totalCostCents += lineCost
    if (!Number.isSafeInteger(totalCostCents)) {
      throw fail.validation('Coût de recette hors limites')
    }
  }

  return {
    totalCostCents,
    unitCostCents: Math.round(totalCostCents / yieldQuantity),
    yieldQuantity,
    estimated: true
  }
}
