import { fail } from '../errors/app-error'
import { normalizeSearchText } from './contact'

const RESERVED_SLUGS = new Set([
  'api',
  'app',
  'admin',
  'www',
  'auth',
  'static',
  'health',
  'docs',
  'support',
  'system'
])

export function normalizeSlug(raw: string): string {
  const slug = normalizeSearchText(raw)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug.length < 3 || slug.length > 60) {
    throw fail.validation('Identifiant de tenant invalide (3 à 60 caractères)')
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw fail.validation('Identifiant de tenant réservé')
  }
  return slug
}

export function assertTimeZone(raw: string): string {
  const timeZone = raw.trim()
  if (timeZone.length === 0 || timeZone.length > 64) {
    throw fail.validation('Fuseau horaire invalide')
  }
  try {
    new Intl.DateTimeFormat('fr-FR', { timeZone })
  } catch {
    throw fail.validation('Fuseau horaire invalide')
  }
  return timeZone
}
