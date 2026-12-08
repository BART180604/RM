import type { Currency } from '../../shared/utils/money'

export const TENANT_STATES = ['ACTIVE', 'SUSPENDED'] as const

export type TenantState = (typeof TENANT_STATES)[number]

export interface CreateTenantInput {
  name: string
  slug: string
  currency?: Currency
  timezone?: string
}

export interface TenantContext {
  tenantId: string
  userId: string
}

export interface TenantDraft {
  name: string
  slug: string
  currency: Currency
  timezone: string
  state: 'ACTIVE'
  createdByUserId: string
  createdAt: Date
}

export interface TenantRecord {
  id: string
  slug: string
  state: TenantState
}

export interface TenantSuspensionInput {
  reason: string
}

export interface TenantSuspension {
  tenantId: string
  state: 'SUSPENDED'
  reason: string
  suspendedAt: Date
  suspendedByUserId: string
}

export interface TenantReactivation {
  tenantId: string
  state: 'ACTIVE'
  reactivatedAt: Date
  reactivatedByUserId: string
}

export interface TenantPersistencePort {
  create(draft: TenantDraft): Promise<{ id: string }>
  suspend(tenantId: string, suspension: TenantSuspension): Promise<void>
  reactivate(tenantId: string, reactivation: TenantReactivation): Promise<void>
}
