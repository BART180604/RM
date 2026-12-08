import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { serviceJournalQuerySchema } from '../src/modules/analytics/analytics.schema'
import {
  buildServiceJournal,
  paymentMethodLabel,
  serviceDay
} from '../src/modules/analytics/analytics.service'
import type { ServiceJournalInput } from '../src/modules/analytics/analytics.types'

const TIME_ZONE = 'Africa/Porto-Novo'
const DAY = '2026-12-08'

function at(iso: string): Date {
  return new Date(iso)
}

function journalInput(overrides: Partial<ServiceJournalInput> = {}): ServiceJournalInput {
  return {
    timeZone: TIME_ZONE,
    orders: [],
    payments: [],
    refunds: [],
    cashSessions: [],
    productionRecords: [],
    stockCounts: [],
    ...overrides
  }
}

test('le jour de service est calculé dans le fuseau de l établissement', () => {
  assert.equal(serviceDay(at('2026-12-08T12:00:00.000Z'), TIME_ZONE), '2026-12-08')
  assert.equal(serviceDay(at('2026-12-08T23:30:00.000Z'), TIME_ZONE), '2026-12-09')
  assert.equal(serviceDay(at('2026-12-07T23:30:00.000Z'), TIME_ZONE), '2026-12-08')
})

test('un journal vide reste lisible et signale un jour sans écriture', () => {
  const journal = buildServiceJournal(journalInput(), DAY)
  assert.equal(journal.day, DAY)
  assert.equal(journal.orders.confirmedValueCents, 0)
  assert.deepEqual(journal.alerts.map((alert) => alert.code), ['EMPTY_DAY'])
  assert.equal(journal.alerts[0].tone, 'NEUTRAL')
})

test('la valeur des commandes ne compte que les commandes confirmées ou terminées', () => {
  const journal = buildServiceJournal(
    journalInput({
      orders: [
        { id: 'o1', createdAt: at('2026-12-08T10:00:00.000Z'), orderState: 'CONFIRMED', totalCents: 5000 },
        { id: 'o2', createdAt: at('2026-12-08T11:00:00.000Z'), orderState: 'COMPLETED', totalCents: 3000 },
        { id: 'o3', createdAt: at('2026-12-08T12:00:00.000Z'), orderState: 'DRAFT', totalCents: 9000 },
        { id: 'o4', createdAt: at('2026-12-08T13:00:00.000Z'), orderState: 'CANCELLED', totalCents: 2000 },
        { id: 'o5', createdAt: at('2026-12-09T10:00:00.000Z'), orderState: 'CONFIRMED', totalCents: 7000 }
      ]
    }),
    DAY
  )
  assert.equal(journal.orders.confirmed, 1)
  assert.equal(journal.orders.completed, 1)
  assert.equal(journal.orders.drafts, 1)
  assert.equal(journal.orders.cancelled, 1)
  assert.equal(journal.orders.confirmedValueCents, 8000)
})

test('les paiements séparent confirmés, en attente, échoués et annulés', () => {
  const journal = buildServiceJournal(
    journalInput({
      payments: [
        { id: 'p1', createdAt: at('2026-12-08T10:00:00.000Z'), method: 'CASH', status: 'CONFIRMED', amountCents: 5000 },
        { id: 'p2', createdAt: at('2026-12-08T11:00:00.000Z'), method: 'MOBILE_MONEY', status: 'PENDING', amountCents: 2000 },
        { id: 'p3', createdAt: at('2026-12-08T12:00:00.000Z'), method: 'CARD', status: 'FAILED', amountCents: 1500 },
        { id: 'p4', createdAt: at('2026-12-08T13:00:00.000Z'), method: 'CASH', status: 'CANCELLED', amountCents: 700 }
      ]
    }),
    DAY
  )
  assert.equal(journal.payments.confirmedCents, 5000)
  assert.equal(journal.payments.pendingCents, 2000)
  assert.equal(journal.payments.failedCents, 1500)
  assert.equal(journal.payments.cancelledCents, 700)
  assert.equal(journal.payments.netConfirmedCents, 5000)
  assert.equal(journal.payments.byMethod.find((item) => item.method === 'CASH')?.confirmedCents, 5000)
  assert.equal(
    journal.payments.byMethod.find((item) => item.method === 'MOBILE_MONEY')?.pendingCents,
    2000
  )
  assert.equal(
    journal.alerts.some((alert) => alert.code === 'PENDING_PAYMENTS' && alert.tone === 'WARNING'),
    true
  )
})

test('les remboursements confirmés sont retranchés du net sans effacer le paiement', () => {
  const journal = buildServiceJournal(
    journalInput({
      payments: [
        { id: 'p1', createdAt: at('2026-12-08T10:00:00.000Z'), method: 'CARD', status: 'CONFIRMED', amountCents: 5000 }
      ],
      refunds: [
        { id: 'r1', createdAt: at('2026-12-08T11:00:00.000Z'), status: 'CONFIRMED', amountCents: 2000 },
        { id: 'r2', createdAt: at('2026-12-08T12:00:00.000Z'), status: 'PENDING', amountCents: 1000 }
      ]
    }),
    DAY
  )
  assert.equal(journal.payments.confirmedCents, 5000)
  assert.equal(journal.payments.refundedCents, 2000)
  assert.equal(journal.payments.netConfirmedCents, 3000)
  assert.equal(journal.alerts.some((alert) => alert.code === 'REFUNDS'), true)
})

test('un écart de caisse non justifié est remonté en danger', () => {
  const journal = buildServiceJournal(
    journalInput({
      cashSessions: [
        {
          id: 'c1',
          openedAt: at('2026-12-08T08:00:00.000Z'),
          closedAt: at('2026-12-08T20:00:00.000Z'),
          state: 'CLOSED',
          expectedAmountCents: 50000,
          countedAmountCents: 48000,
          varianceCents: -2000,
          varianceReason: null
        },
        {
          id: 'c2',
          openedAt: at('2026-12-08T08:00:00.000Z'),
          closedAt: at('2026-12-08T20:00:00.000Z'),
          state: 'CLOSED',
          expectedAmountCents: 10000,
          countedAmountCents: 10200,
          varianceCents: 200,
          varianceReason: 'Erreur de rendu de monnaie'
        }
      ]
    }),
    DAY
  )
  assert.equal(journal.cash.closed, 2)
  assert.equal(journal.cash.unexplainedVariances, 1)
  assert.equal(journal.cash.varianceCents, -1800)
  assert.equal(
    journal.alerts.some((alert) => alert.code === 'CASH_VARIANCE' && alert.tone === 'DANGER'),
    true
  )
})

test('la production rapporte vendu, restant et perdu sans revente automatique', () => {
  const journal = buildServiceJournal(
    journalInput({
      productionRecords: [
        {
          id: 'prod1',
          serviceDate: DAY,
          producedQuantity: 20,
          soldQuantity: 12,
          remainingQuantity: 6,
          lostQuantity: 2
        }
      ]
    }),
    DAY
  )
  assert.equal(journal.production.producedQuantity, 20)
  assert.equal(journal.production.soldQuantity, 12)
  assert.equal(journal.production.remainingQuantity, 6)
  assert.equal(journal.production.lostQuantity, 2)
  assert.equal(journal.alerts.some((alert) => alert.code === 'PRODUCTION_LOSS'), true)
  assert.equal(
    journal.entries.some((entry) => entry.detail.includes('Aucune revente automatique')),
    true
  )
})

test('seuls les écarts d inventaire sans motif sont comptés et valorisés', () => {
  const journal = buildServiceJournal(
    journalInput({
      stockCounts: [
        {
          id: 's1',
          countedAt: at('2026-12-08T18:00:00.000Z'),
          lines: [
            { theoreticalBaseUnits: 10, countedBaseUnits: 8, estimatedValueCents: 500, reason: null },
            { theoreticalBaseUnits: 5, countedBaseUnits: 4, estimatedValueCents: 300, reason: 'Casse' },
            { theoreticalBaseUnits: 3, countedBaseUnits: 3, estimatedValueCents: 0, reason: null }
          ]
        }
      ]
    }),
    DAY
  )
  assert.equal(journal.stock.unexplainedLines, 1)
  assert.equal(journal.stock.estimatedVarianceValueCents, 500)
  assert.equal(journal.alerts.some((alert) => alert.code === 'STOCK_VARIANCE'), true)
})

test('un montant non entier est refusé', () => {
  assert.throws(
    () =>
      buildServiceJournal(
        journalInput({
          payments: [
            { id: 'p1', createdAt: at('2026-12-08T10:00:00.000Z'), method: 'CASH', status: 'CONFIRMED', amountCents: 1000.5 }
          ]
        }),
        DAY
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un jour mal formé ou un fuseau invalide est refusé', () => {
  assert.throws(
    () => buildServiceJournal(journalInput(), '2026/12/08'),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => buildServiceJournal(journalInput({ timeZone: 'Mars/Olympus' }), DAY),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le schéma de requête n accepte ni tenant ni établissement', () => {
  assert.throws(
    () => parseOrThrow(serviceJournalQuerySchema, { day: DAY, tenantId: 'x' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.deepEqual(parseOrThrow(serviceJournalQuerySchema, { day: DAY }), { day: DAY })
})

test('les libellés de moyens de paiement restent en français', () => {
  assert.equal(paymentMethodLabel('CASH'), 'Espèces')
  assert.equal(paymentMethodLabel('MOBILE_MONEY'), 'Mobile money')
  assert.equal(paymentMethodLabel('CARD'), 'Carte')
  assert.equal(paymentMethodLabel('OTHER'), 'Autre')
})
