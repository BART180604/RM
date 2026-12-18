export interface CustomerInput {
  name?: string
  phone?: string
  email?: string
  preferences?: string
}

export interface CustomerUpdateInput {
  name?: string
  phone?: string
  email?: string
  preferences?: string
}

export interface CustomerContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface CustomerDraft {
  tenantId: string
  establishmentId: string | null
  name: string | null
  phone: string | null
  email: string | null
  preferences: string | null
  createdByUserId: string
  createdAt: Date
}

export interface CustomerStateRecord {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  preferences: string | null
  anonymizedAt: Date | null
  hasOrders: boolean
}

export interface CustomerUpdate {
  name: string | null
  phone: string | null
  email: string | null
  preferences: string | null
  updatedAt: Date
}

export interface CustomerAnonymizationInput {
  reason: string
}

export type CustomerScrubbedField = 'name' | 'phone' | 'email' | 'preferences'

export interface CustomerAnonymization {
  customerId: string
  reason: string
  anonymizedAt: Date
  anonymizedByUserId: string
  retainedOrderCount: number
  scrubbedFields: readonly CustomerScrubbedField[]
}

export interface CustomerPersistencePort {
  create(draft: CustomerDraft): Promise<{ id: string }>
  update(tenantId: string, customerId: string, update: CustomerUpdate): Promise<void>
  anonymize(
    tenantId: string,
    customerId: string,
    anonymization: CustomerAnonymization
  ): Promise<void>
}
