export const MINOR_UNITS = {
  XOF: 1,
  EUR: 100,
  USD: 100,
  FCFA: 1
} as const

export type Currency = keyof typeof MINOR_UNITS

export function toMinorUnits(amount: number, currency: Currency): number {
  const scale = MINOR_UNITS[currency]
  if (!Number.isFinite(amount)) {
    throw new RangeError('Montant invalide')
  }
  return Math.round(amount * scale)
}

export function fromMinorUnits(value: number, currency: Currency): number {
  return value / MINOR_UNITS[currency]
}

export function formatMinorUnits(value: number, currency: Currency, locale = 'fr-FR'): string {
  const fractionDigits = Math.log10(MINOR_UNITS[currency])
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  }).format(fromMinorUnits(value, currency))
}

export function sumMinorUnits(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function allocateMinorUnits(total: number, weights: readonly number[]): number[] {
  if (weights.length === 0) return []
  const weightTotal = sumMinorUnits(weights)
  if (weightTotal <= 0) throw new RangeError('Poids invalides')
  const raw = weights.map((weight) => (total * weight) / weightTotal)
  const allocated = raw.map((value) => Math.round(value))
  let remainder = total - sumMinorUnits(allocated)
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction)
  for (let cursor = 0; remainder !== 0; cursor += 1, remainder += remainder > 0 ? -1 : 1) {
    allocated[order[cursor % order.length].index] += remainder > 0 ? 1 : -1
  }
  return allocated
}
