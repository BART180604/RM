export const WEEKDAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY'
] as const

export type Weekday = (typeof WEEKDAYS)[number]

export interface OpeningInterval {
  opensAt: string
  closesAt: string
}

export type OpeningHours = Partial<Record<Weekday, readonly OpeningInterval[]>>

export interface CreateEstablishmentInput {
  name: string
  address?: string
  phone?: string
  taxRateBps?: number
  openingHours?: OpeningHours
}

export interface EstablishmentContext {
  tenantId: string
  userId: string
}

export interface EstablishmentDraft {
  tenantId: string
  name: string
  address: string | null
  phone: string | null
  taxRateBps: number
  openingHours: OpeningHours | null
  isActive: true
  createdByUserId: string
  createdAt: Date
}

export interface EstablishmentRecord {
  id: string
  name: string
  isActive: boolean
}

export interface EstablishmentDeactivationInput {
  reason: string
}

export interface EstablishmentDeactivation {
  establishmentId: string
  isActive: false
  reason: string
  deactivatedAt: Date
  deactivatedByUserId: string
}

export interface EstablishmentReactivation {
  establishmentId: string
  isActive: true
  reactivatedAt: Date
  reactivatedByUserId: string
}

export interface EstablishmentPersistencePort {
  create(draft: EstablishmentDraft): Promise<{ id: string }>
  deactivate(tenantId: string, establishmentId: string, deactivation: EstablishmentDeactivation): Promise<void>
  reactivate(tenantId: string, establishmentId: string, reactivation: EstablishmentReactivation): Promise<void>
}
