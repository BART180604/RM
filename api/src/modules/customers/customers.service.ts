import { fail } from '../../shared/errors/app-error'
import {
  normalizeEmail,
  normalizePhone,
  normalizeSearchText,
  normalizeText
} from '../../shared/utils/contact'
import type {
  CustomerAnonymization,
  CustomerAnonymizationInput,
  CustomerContext,
  CustomerDraft,
  CustomerInput,
  CustomerStateRecord,
  CustomerUpdate,
  CustomerUpdateInput
} from './customers.types'

function assertReason(value: string, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function normalizeOptionalPhone(value: string | undefined): string | null {
  const raw = normalizeText(value)
  return raw === null ? null : normalizePhone(raw)
}

function normalizeOptionalEmail(value: string | undefined): string | null {
  const raw = normalizeText(value)
  return raw === null ? null : normalizeEmail(raw)
}

function assertIdentifiable(customer: {
  name: string | null
  phone: string | null
  email: string | null
}): void {
  if (customer.name === null && customer.phone === null && customer.email === null) {
    throw fail.validation('Un client doit avoir au moins un nom, un téléphone ou un e-mail')
  }
}

export function buildCustomerDraft(
  input: CustomerInput,
  context: CustomerContext,
  now = new Date()
): CustomerDraft {
  const draft: CustomerDraft = {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    name: normalizeText(input.name),
    phone: normalizeOptionalPhone(input.phone),
    email: normalizeOptionalEmail(input.email),
    preferences: normalizeText(input.preferences),
    createdByUserId: context.userId,
    createdAt: now
  }
  assertIdentifiable(draft)
  return draft
}

export function assertUniquePhone(phone: string | null, existingPhones: readonly string[]): void {
  if (phone === null) {
    return
  }
  const normalized = normalizePhone(phone)
  if (existingPhones.some((existing) => normalizePhone(existing) === normalized)) {
    throw fail.conflict('Un client porte déjà ce numéro de téléphone')
  }
}

export function applyCustomerUpdate(
  current: CustomerStateRecord,
  input: CustomerUpdateInput,
  now = new Date()
): CustomerUpdate {
  if (current.anonymizedAt !== null) {
    throw fail.conflict('Un client anonymisé ne peut plus être modifié')
  }
  const next = {
    name: input.name === undefined ? current.name : normalizeText(input.name),
    phone: input.phone === undefined ? current.phone : normalizeOptionalPhone(input.phone),
    email: input.email === undefined ? current.email : normalizeOptionalEmail(input.email),
    preferences:
      input.preferences === undefined ? current.preferences : normalizeText(input.preferences)
  }
  assertIdentifiable(next)
  return { ...next, updatedAt: now }
}

export function anonymizeCustomer(
  customer: CustomerStateRecord,
  input: CustomerAnonymizationInput,
  actorId: string,
  now = new Date(),
  retainedOrderCount = 0
): CustomerAnonymization {
  if (customer.anonymizedAt !== null) {
    throw fail.conflict('Le client est déjà anonymisé')
  }
  if (!Number.isSafeInteger(retainedOrderCount) || retainedOrderCount < 0) {
    throw fail.validation('Nombre de commandes conservées invalide')
  }
  return {
    customerId: customer.id,
    reason: assertReason(input.reason, 'Anonymisation'),
    anonymizedAt: now,
    anonymizedByUserId: actorId,
    retainedOrderCount,
    scrubbedFields: ['name', 'phone', 'email', 'preferences']
  }
}

export function matchesCustomerQuery(
  customer: Pick<CustomerStateRecord, 'name' | 'phone' | 'email'>,
  query: string
): boolean {
  const normalizedQuery = normalizeSearchText(query)
  if (normalizedQuery.length === 0) {
    return false
  }
  const name = customer.name === null ? '' : normalizeSearchText(customer.name)
  const email = customer.email === null ? '' : customer.email.toLowerCase()
  const digitsQuery = normalizedQuery.replace(/\D/g, '')
  const phone = customer.phone === null ? '' : customer.phone.replace(/\D/g, '')

  return (
    name.includes(normalizedQuery) ||
    email.includes(normalizedQuery) ||
    (digitsQuery.length > 0 && phone.includes(digitsQuery))
  )
}
