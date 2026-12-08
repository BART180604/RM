import { fail } from '../../shared/errors/app-error'
import { normalizePhone, normalizeText } from '../../shared/utils/contact'
import type {
  CreateEstablishmentInput,
  EstablishmentContext,
  EstablishmentDeactivation,
  EstablishmentDeactivationInput,
  EstablishmentDraft,
  EstablishmentReactivation,
  EstablishmentRecord,
  OpeningHours,
  OpeningInterval,
  Weekday
} from './establishments.types'
import { WEEKDAYS } from './establishments.types'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const MAX_INTERVALS_PER_DAY = 4

function assertReason(value: string, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function minutesOfDay(time: string): number {
  const [hours, minutes] = time.split(':').map((part) => Number(part))
  return hours * 60 + minutes
}

function normalizeInterval(interval: OpeningInterval, day: Weekday): OpeningInterval {
  if (!TIME_PATTERN.test(interval.opensAt) || !TIME_PATTERN.test(interval.closesAt)) {
    throw fail.validation(`Horaire invalide pour ${day} (HH:MM attendu)`)
  }
  if (minutesOfDay(interval.opensAt) >= minutesOfDay(interval.closesAt)) {
    throw fail.validation(`Un intervalle de ${day} doit se terminer après son début`)
  }
  return { opensAt: interval.opensAt, closesAt: interval.closesAt }
}

export function normalizeOpeningHours(input: OpeningHours | undefined): OpeningHours | null {
  if (input === undefined) {
    return null
  }
  const normalized: OpeningHours = {}
  let totalIntervals = 0

  for (const day of WEEKDAYS) {
    const intervals = input[day]
    if (intervals === undefined) {
      continue
    }
    if (intervals.length === 0) {
      throw fail.validation(`Aucun intervalle fourni pour ${day}`)
    }
    if (intervals.length > MAX_INTERVALS_PER_DAY) {
      throw fail.validation(`Trop d intervalles pour ${day}`)
    }
    const sorted = intervals
      .map((interval) => normalizeInterval(interval, day))
      .sort((a, b) => minutesOfDay(a.opensAt) - minutesOfDay(b.opensAt))
    for (let index = 1; index < sorted.length; index += 1) {
      if (minutesOfDay(sorted[index].opensAt) < minutesOfDay(sorted[index - 1].closesAt)) {
        throw fail.conflict(`Intervalles qui se chevauchent pour ${day}`)
      }
    }
    normalized[day] = sorted
    totalIntervals += sorted.length
  }

  if (totalIntervals === 0) {
    throw fail.validation('Au moins un jour d ouverture est requis')
  }
  return normalized
}

export function buildEstablishmentDraft(
  input: CreateEstablishmentInput,
  context: EstablishmentContext,
  now = new Date()
): EstablishmentDraft {
  const name = normalizeText(input.name)
  if (name === null || name.length < 2) {
    throw fail.validation('Nom de l établissement requis (2 caractères minimum)')
  }
  const taxRateBps = input.taxRateBps ?? 0
  if (!Number.isSafeInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10000) {
    throw fail.validation('Taux de taxe invalide (0 à 10000 points de base)')
  }

  return {
    tenantId: context.tenantId,
    name,
    address: normalizeText(input.address),
    phone: input.phone === undefined ? null : normalizePhone(input.phone),
    taxRateBps,
    openingHours: normalizeOpeningHours(input.openingHours),
    isActive: true,
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function assertUniqueEstablishmentName(
  name: string,
  existingNames: readonly string[]
): void {
  const normalized = normalizeText(name)?.toLowerCase() ?? ''
  if (
    normalized.length > 0 &&
    existingNames.some((existing) => normalizeText(existing)?.toLowerCase() === normalized)
  ) {
    throw fail.conflict('Un établissement porte déjà ce nom')
  }
}

export function deactivateEstablishment(
  establishment: EstablishmentRecord,
  activeEstablishmentCount: number,
  input: EstablishmentDeactivationInput,
  actorId: string,
  now = new Date()
): EstablishmentDeactivation {
  if (!establishment.isActive) {
    throw fail.conflict('L établissement est déjà désactivé')
  }
  if (!Number.isSafeInteger(activeEstablishmentCount) || activeEstablishmentCount < 1) {
    throw fail.validation('Nombre d établissements actifs invalide')
  }
  if (activeEstablishmentCount <= 1) {
    throw fail.conflict('Impossible de désactiver le dernier établissement actif')
  }
  return {
    establishmentId: establishment.id,
    isActive: false,
    reason: assertReason(input.reason, 'Désactivation de l établissement'),
    deactivatedAt: now,
    deactivatedByUserId: actorId
  }
}

export function reactivateEstablishment(
  establishment: EstablishmentRecord,
  actorId: string,
  now = new Date()
): EstablishmentReactivation {
  if (establishment.isActive) {
    throw fail.conflict('L établissement est déjà actif')
  }
  return {
    establishmentId: establishment.id,
    isActive: true,
    reactivatedAt: now,
    reactivatedByUserId: actorId
  }
}
