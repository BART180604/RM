import { fail } from '../../shared/errors/app-error'
import { WASTE_REASONS } from './production.types'
import type {
  CreateProductionPlanInput,
  DeclareWasteInput,
  ProductionBatchDraft,
  ProductionContext,
  ProductionPlanConfirmation,
  ProductionPlanDraft,
  ProductionPlanRecord,
  RecordProductionBatchInput,
  ServiceBilan,
  ServiceBilanInput,
  WasteDeclarationDraft
} from './production.types'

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

function parseUtcDate(value: string, label: string): Date {
  const date = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value)
  if (Number.isNaN(date.getTime())) {
    throw fail.validation(`${label} invalide`)
  }
  if (value.length === 10 && date.toISOString().slice(0, 10) !== value) {
    throw fail.validation(`${label} invalide`)
  }
  return date
}

function rateBps(part: number, whole: number): number {
  if (whole === 0) {
    return 0
  }
  return Math.round((part * 10000) / whole)
}

export function buildProductionPlan(
  input: CreateProductionPlanInput,
  context: ProductionContext,
  now = new Date()
): ProductionPlanDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le plan de production')
  }
  assertNonNegativeInteger(input.targetQuantity, 'Quantité cible')
  const serviceLabel = normalizeText(input.serviceLabel)
  if (serviceLabel === null) {
    throw fail.validation('Libellé de service requis')
  }

  let suggestedQuantity: number | null = null
  if (input.suggestedQuantity !== undefined) {
    assertNonNegativeInteger(input.suggestedQuantity, 'Quantité suggérée')
    suggestedQuantity = input.suggestedQuantity
  }

  const rawSources = input.suggestionSources ?? []
  const suggestionSources = rawSources
    .map((source) => normalizeText(source))
    .filter((source): source is string => source !== null)
  if (suggestedQuantity !== null && suggestionSources.length === 0) {
    throw fail.validation('Une suggestion de production doit afficher au moins une source')
  }
  if (suggestedQuantity === null && suggestionSources.length > 0) {
    throw fail.validation('Des sources sont fournies sans suggestion de production')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    productId: input.productId,
    serviceDate: parseUtcDate(input.serviceDate, 'Date de service'),
    serviceLabel,
    suggestedQuantity,
    suggestionSources,
    targetQuantity: input.targetQuantity,
    confirmedByUserId: null,
    confirmedAt: null,
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function confirmProductionPlan(
  plan: ProductionPlanRecord,
  targetQuantity: number,
  actorId: string,
  now = new Date()
): ProductionPlanConfirmation {
  if (plan.confirmedAt !== null) {
    throw fail.conflict('Le plan de production est déjà confirmé')
  }
  assertNonNegativeInteger(targetQuantity, 'Quantité cible')
  return {
    targetQuantity,
    confirmedByUserId: actorId,
    confirmedAt: now
  }
}

export function buildProductionBatch(
  input: RecordProductionBatchInput,
  context: ProductionContext,
  now = new Date()
): ProductionBatchDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le lot de production')
  }
  assertPositiveInteger(input.producedQuantity, 'Quantité produite')
  const preparedAt = parseUtcDate(input.preparedAt, 'Date de préparation')
  const bestBeforeAt =
    input.bestBeforeAt === undefined ? null : parseUtcDate(input.bestBeforeAt, 'Date limite')
  if (bestBeforeAt !== null && bestBeforeAt.getTime() <= preparedAt.getTime()) {
    throw fail.validation('La date limite doit suivre la préparation')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    planId: input.planId ?? null,
    productId: input.productId,
    producedQuantity: input.producedQuantity,
    preparedAt,
    bestBeforeAt,
    producedByUserId: context.userId,
    createdAt: now
  }
}

export function declareWaste(
  input: DeclareWasteInput,
  context: ProductionContext,
  now = new Date()
): WasteDeclarationDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour la perte')
  }
  assertPositiveInteger(input.quantity, 'Quantité perdue')
  if (!WASTE_REASONS.includes(input.reason)) {
    throw fail.validation('Motif de perte inconnu')
  }
  if (input.estimatedValueCents !== undefined) {
    assertNonNegativeInteger(input.estimatedValueCents, 'Valeur estimée')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    productId: input.productId,
    batchId: input.batchId ?? null,
    quantity: input.quantity,
    reason: input.reason,
    estimatedValueCents: input.estimatedValueCents ?? null,
    declaredByUserId: context.userId,
    declaredAt: now
  }
}

export function computeServiceBilan(input: ServiceBilanInput): ServiceBilan {
  assertNonNegativeInteger(input.producedQuantity, 'Quantité produite')
  assertNonNegativeInteger(input.soldQuantity, 'Quantité vendue')
  assertNonNegativeInteger(input.lostQuantity, 'Quantité perdue')
  const reservedQuantity = input.reservedQuantity ?? 0
  assertNonNegativeInteger(reservedQuantity, 'Quantité réservée')

  if (input.soldQuantity + input.lostQuantity > input.producedQuantity) {
    throw fail.validation('Vendu et perdu dépassent la production')
  }
  if (reservedQuantity > input.producedQuantity) {
    throw fail.validation('La quantité réservée dépasse la production')
  }

  const remainingQuantity = input.producedQuantity - input.soldQuantity - input.lostQuantity
  return {
    producedQuantity: input.producedQuantity,
    soldQuantity: input.soldQuantity,
    lostQuantity: input.lostQuantity,
    reservedQuantity,
    remainingQuantity,
    soldRateBps: rateBps(input.soldQuantity, input.producedQuantity),
    lossRateBps: rateBps(input.lostQuantity, input.producedQuantity),
    leftoverRateBps: rateBps(remainingQuantity, input.producedQuantity),
    estimated: true,
    resaleDecision: 'OPERATOR'
  }
}
