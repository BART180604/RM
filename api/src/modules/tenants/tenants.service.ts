import { fail } from '../../shared/errors/app-error'
import { normalizeText } from '../../shared/utils/contact'
import { assertTimeZone, normalizeSlug } from '../../shared/utils/identifiers'
import { MINOR_UNITS, type Currency } from '../../shared/utils/money'
import type {
  CreateTenantInput,
  TenantContext,
  TenantDraft,
  TenantReactivation,
  TenantRecord,
  TenantSuspension,
  TenantSuspensionInput
} from './tenants.types'

const DEFAULT_CURRENCY: Currency = 'XOF'
const DEFAULT_TIMEZONE = 'Africa/Porto-Novo'

function assertCurrency(value: string): Currency {
  if (!Object.prototype.hasOwnProperty.call(MINOR_UNITS, value)) {
    throw fail.validation('Devise non prise en charge')
  }
  return value as Currency
}

function assertReason(value: string, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

export function buildTenantDraft(
  input: CreateTenantInput,
  context: TenantContext,
  now = new Date()
): TenantDraft {
  const name = normalizeText(input.name)
  if (name === null || name.length < 2) {
    throw fail.validation('Nom du tenant requis (2 caractères minimum)')
  }
  return {
    name,
    slug: normalizeSlug(input.slug),
    currency: input.currency === undefined ? DEFAULT_CURRENCY : assertCurrency(input.currency),
    timezone: input.timezone === undefined ? DEFAULT_TIMEZONE : assertTimeZone(input.timezone),
    state: 'ACTIVE',
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function assertUniqueSlug(slug: string, existingSlugs: readonly string[]): void {
  const normalized = normalizeSlug(slug)
  if (existingSlugs.some((existing) => normalizeSlug(existing) === normalized)) {
    throw fail.conflict('Un tenant porte déjà cet identifiant')
  }
}

export function suspendTenant(
  tenant: TenantRecord,
  input: TenantSuspensionInput,
  actorId: string,
  now = new Date()
): TenantSuspension {
  if (tenant.state === 'SUSPENDED') {
    throw fail.conflict('Le tenant est déjà suspendu')
  }
  return {
    tenantId: tenant.id,
    state: 'SUSPENDED',
    reason: assertReason(input.reason, 'Suspension du tenant'),
    suspendedAt: now,
    suspendedByUserId: actorId
  }
}

export function reactivateTenant(
  tenant: TenantRecord,
  actorId: string,
  now = new Date()
): TenantReactivation {
  if (tenant.state !== 'SUSPENDED') {
    throw fail.conflict('Le tenant n est pas suspendu')
  }
  return {
    tenantId: tenant.id,
    state: 'ACTIVE',
    reactivatedAt: now,
    reactivatedByUserId: actorId
  }
}
