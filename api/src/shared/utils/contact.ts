import { fail } from '../errors/app-error'

export function normalizePhone(raw: string): string {
  const digits = raw
    .trim()
    .replace(/[\s().-]/g, '')
    .replace(/^\+/, '')
    .replace(/^00/, '')
  if (!/^\d{6,15}$/.test(digits)) {
    throw fail.validation('Numéro de téléphone invalide')
  }
  return digits
}

export function normalizeEmail(raw: string): string {
  const email = raw.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw fail.validation('Adresse e-mail invalide')
  }
  return email
}

export function normalizeSearchText(raw: string): string {
  return raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function normalizeText(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length === 0 ? null : trimmed
}
