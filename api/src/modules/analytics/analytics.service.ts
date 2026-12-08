import { fail } from '../../shared/errors/app-error'
import { assertTimeZone } from '../../shared/utils/identifiers'
import type {
  JournalAlert,
  JournalEntry,
  PaymentMethodSummary,
  ReportCashSession,
  ReportPayment,
  ReportPaymentMethod,
  ReportStockCountLine,
  ServiceJournal,
  ServiceJournalInput
} from './analytics.types'
import { REPORT_PAYMENT_METHODS } from './analytics.types'

function assertNonNegativeQuantity(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} doit être une quantité entière positive`)
  }
}

function assertCents(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} doit être un montant entier positif en centimes`)
  }
}

function assertSignedCents(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw fail.validation(`${label} doit être un écart entier en centimes`)
  }
}

export function serviceDay(at: Date, timeZone: string): string {
  const zone = assertTimeZone(timeZone)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(at)
  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}

export function paymentMethodLabel(method: ReportPaymentMethod): string {
  switch (method) {
    case 'CASH':
      return 'Espèces'
    case 'MOBILE_MONEY':
      return 'Mobile money'
    case 'CARD':
      return 'Carte'
    default:
      return 'Autre'
  }
}

function cashSessionDay(session: ReportCashSession, timeZone: string): string {
  return serviceDay(session.closedAt ?? session.openedAt, timeZone)
}

function emptyByMethod(): PaymentMethodSummary[] {
  return REPORT_PAYMENT_METHODS.map((method) => ({
    method,
    confirmedCents: 0,
    pendingCents: 0
  }))
}

function isUnexplainedCash(session: ReportCashSession): boolean {
  if (session.state !== 'CLOSED' || session.varianceCents === null) {
    return false
  }
  return session.varianceCents !== 0 && (session.varianceReason ?? '').trim().length === 0
}

function unexplainedStockLines(count: { lines: readonly ReportStockCountLine[] }): ReportStockCountLine[] {
  return count.lines.filter((line) => {
    const difference = line.countedBaseUnits - line.theoreticalBaseUnits
    return difference !== 0 && (line.reason ?? '').trim().length === 0
  })
}

function buildAlerts(journal: ServiceJournal): JournalAlert[] {
  const hasData = Object.values(journal.completeness).some(Boolean)
  if (!hasData) {
    return [
      {
        code: 'EMPTY_DAY',
        label: 'Jour sans écriture',
        detail: 'Aucune donnée enregistrée pour ce jour. Le rapport peut être vide sans erreur.',
        tone: 'NEUTRAL'
      }
    ]
  }

  const alerts: JournalAlert[] = []
  if (journal.payments.pendingCents > 0) {
    alerts.push({
      code: 'PENDING_PAYMENTS',
      label: 'Encaissements en attente',
      detail: 'Ces montants ne sont pas comptés comme encaissés dans ce journal.',
      tone: 'WARNING'
    })
  }
  if (journal.payments.refundedCents > 0) {
    alerts.push({
      code: 'REFUNDS',
      label: 'Remboursements conservés',
      detail: 'Les remboursements restent lisibles à côté du paiement d origine.',
      tone: 'WARNING'
    })
  }
  if (journal.cash.unexplainedVariances > 0) {
    alerts.push({
      code: 'CASH_VARIANCE',
      label: 'Écart de caisse sans motif',
      detail: 'Une clôture présente un écart non justifié : à expliquer avant validation.',
      tone: 'DANGER'
    })
  }
  if (journal.stock.unexplainedLines > 0) {
    alerts.push({
      code: 'STOCK_VARIANCE',
      label: 'Écarts d inventaire à expliquer',
      detail: 'La valeur affichée est estimée ; elle ne constitue pas une perte confirmée.',
      tone: 'WARNING'
    })
  }
  if (journal.production.lostQuantity > 0) {
    alerts.push({
      code: 'PRODUCTION_LOSS',
      label: 'Pertes déclarées',
      detail: 'L invendu suivi n est pas reclassé automatiquement en perte.',
      tone: 'WARNING'
    })
  }

  if (alerts.length === 0) {
    alerts.push({
      code: 'CLEAR',
      label: 'Aucun écart détecté',
      detail: 'Lecture limitée aux écritures affichées, pas un rapprochement définitif.',
      tone: 'SUCCESS'
    })
  }
  return alerts
}

export function buildServiceJournal(input: ServiceJournalInput, day: string): ServiceJournal {
  const timeZone = assertTimeZone(input.timeZone)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw fail.validation('Jour de service invalide (AAAA-MM-JJ attendu)')
  }

  const orders = input.orders.filter((order) => serviceDay(order.createdAt, timeZone) === day)
  const payments = input.payments.filter(
    (payment) => serviceDay(payment.createdAt, timeZone) === day
  )
  const refunds = input.refunds.filter((refund) => serviceDay(refund.createdAt, timeZone) === day)
  const cashSessions = input.cashSessions.filter(
    (session) => cashSessionDay(session, timeZone) === day
  )
  const productionRecords = input.productionRecords.filter(
    (record) => record.serviceDate === day
  )
  const stockCounts = input.stockCounts.filter(
    (count) => serviceDay(count.countedAt, timeZone) === day
  )

  const confirmedOrders = orders.filter((order) => order.orderState === 'CONFIRMED')
  const completedOrders = orders.filter((order) => order.orderState === 'COMPLETED')
  let confirmedValueCents = 0
  for (const order of [...confirmedOrders, ...completedOrders]) {
    assertCents(order.totalCents, 'Valeur de commande')
    confirmedValueCents += order.totalCents
  }

  const byMethod = emptyByMethod()
  let confirmedCents = 0
  let pendingCents = 0
  let failedCents = 0
  let cancelledCents = 0

  for (const payment of payments) {
    assertCents(payment.amountCents, 'Paiement')
    const method = byMethod.find((item) => item.method === payment.method)
    if (!method) {
      continue
    }
    if (payment.status === 'CONFIRMED') {
      confirmedCents += payment.amountCents
      method.confirmedCents += payment.amountCents
    } else if (payment.status === 'PENDING') {
      pendingCents += payment.amountCents
      method.pendingCents += payment.amountCents
    } else if (payment.status === 'FAILED') {
      failedCents += payment.amountCents
    } else {
      cancelledCents += payment.amountCents
    }
  }

  let refundedCents = 0
  for (const refund of refunds) {
    assertCents(refund.amountCents, 'Remboursement')
    if (refund.status === 'CONFIRMED') {
      refundedCents += refund.amountCents
    }
  }
  const netConfirmedCents = confirmedCents - refundedCents

  const openCash = cashSessions.filter((session) => session.state === 'OPEN').length
  const closedCash = cashSessions.filter((session) => session.state === 'CLOSED').length
  const unexplainedCash = cashSessions.filter(isUnexplainedCash).length
  let cashVarianceCents = 0
  for (const session of cashSessions) {
    if (session.state !== 'CLOSED' || session.varianceCents === null) {
      continue
    }
    assertSignedCents(session.varianceCents, 'Écart de caisse')
    cashVarianceCents += session.varianceCents
  }

  let producedQuantity = 0
  let soldQuantity = 0
  let remainingQuantity = 0
  let lostQuantity = 0
  for (const record of productionRecords) {
    assertNonNegativeQuantity(record.producedQuantity, 'Quantité produite')
    assertNonNegativeQuantity(record.soldQuantity, 'Quantité vendue')
    assertNonNegativeQuantity(record.remainingQuantity, 'Quantité restante')
    assertNonNegativeQuantity(record.lostQuantity, 'Quantité perdue')
    producedQuantity += record.producedQuantity
    soldQuantity += record.soldQuantity
    remainingQuantity += record.remainingQuantity
    lostQuantity += record.lostQuantity
  }

  let unexplainedLines = 0
  let estimatedVarianceValueCents = 0
  for (const count of stockCounts) {
    for (const line of unexplainedStockLines(count)) {
      assertCents(line.estimatedValueCents, 'Valeur estimée d un écart')
      unexplainedLines += 1
      estimatedVarianceValueCents += line.estimatedValueCents
    }
  }

  const journal: ServiceJournal = {
    day,
    timeZone,
    completeness: {
      orders: orders.length > 0,
      payments: payments.length > 0,
      cash: cashSessions.length > 0,
      production: productionRecords.length > 0,
      stock: stockCounts.length > 0
    },
    orders: {
      confirmed: confirmedOrders.length,
      completed: completedOrders.length,
      cancelled: orders.filter((order) => order.orderState === 'CANCELLED').length,
      drafts: orders.filter((order) => order.orderState === 'DRAFT').length,
      confirmedValueCents
    },
    payments: {
      confirmedCents,
      pendingCents,
      failedCents,
      cancelledCents,
      refundedCents,
      netConfirmedCents,
      byMethod
    },
    cash: {
      open: openCash,
      closed: closedCash,
      unexplainedVariances: unexplainedCash,
      varianceCents: cashVarianceCents
    },
    production: {
      producedQuantity,
      soldQuantity,
      remainingQuantity,
      lostQuantity
    },
    stock: {
      unexplainedLines,
      estimatedVarianceValueCents
    },
    alerts: [],
    entries: []
  }

  journal.alerts = buildAlerts(journal)
  journal.entries = buildEntries(journal, {
    orders,
    payments,
    refunds,
    cashSessions,
    productionRecords,
    stockCounts
  }).sort((left, right) => left.at.getTime() - right.at.getTime())

  return journal
}

function buildEntries(
  journal: ServiceJournal,
  input: {
    orders: readonly { id: string }[]
    payments: readonly ReportPayment[]
    refunds: readonly { amountCents: number }[]
    cashSessions: readonly ReportCashSession[]
    productionRecords: readonly { id: string }[]
    stockCounts: readonly { id: string; countedAt: Date; lines: readonly ReportStockCountLine[] }[]
  }
): JournalEntry[] {
  const day = `${journal.day}T00:00:00.000Z`
  const dayMs = Date.parse(day)
  const at = (hour: number): Date => new Date(dayMs + hour * 3_600_000)
  const entries: JournalEntry[] = []

  if (input.orders.length > 0) {
    entries.push({
      id: `ENTRY-${journal.day}-ORDERS`,
      at: at(8),
      section: 'ORDERS',
      label: 'Commandes du jour',
      detail: `${journal.orders.drafts} brouillon(s), ${journal.orders.cancelled} annulation(s). La valeur ne comprend que les commandes confirmées ou terminées.`,
      amountCents: journal.orders.confirmedValueCents,
      quantity: journal.orders.confirmed + journal.orders.completed,
      tone: journal.orders.confirmed + journal.orders.completed > 0 ? 'SUCCESS' : 'WARNING'
    })
  }

  if (input.payments.length > 0) {
    entries.push({
      id: `ENTRY-${journal.day}-PAYMENTS`,
      at: at(9),
      section: 'PAYMENTS',
      label: 'Encaissements confirmés',
      detail:
        'Montants en attente, échoués ou annulés restent séparés de l encaissement confirmé.',
      amountCents: journal.payments.confirmedCents,
      quantity: input.payments.filter((payment) => payment.status === 'CONFIRMED').length,
      tone: journal.payments.pendingCents > 0 ? 'WARNING' : 'SUCCESS'
    })
  }

  if (input.refunds.length > 0) {
    entries.push({
      id: `ENTRY-${journal.day}-REFUNDS`,
      at: at(10),
      section: 'PAYMENTS',
      label: 'Remboursements tracés',
      detail: 'Le paiement d origine et son remboursement restent lisibles séparément.',
      amountCents: journal.payments.refundedCents,
      quantity: input.refunds.length,
      tone: 'WARNING'
    })
  }

  for (const session of input.cashSessions) {
    const difference = session.varianceCents
    if (difference !== null) {
      assertSignedCents(difference, 'Écart de caisse')
    }
    entries.push({
      id: `ENTRY-${session.id}`,
      at: session.closedAt ?? session.openedAt,
      section: 'CASH',
      label: session.state === 'CLOSED' ? 'Clôture de caisse' : 'Caisse ouverte',
      detail:
        difference === null
          ? 'Solde non arrêté : aucune clôture n est affirmée.'
          : isUnexplainedCash(session)
            ? 'Écart sans motif : à expliquer avant toute validation.'
            : session.varianceReason || 'Écart justifié ou solde conforme.',
      amountCents: difference,
      quantity: null,
      tone: isUnexplainedCash(session)
        ? 'DANGER'
        : session.state === 'OPEN'
          ? 'WARNING'
          : 'SUCCESS'
    })
  }

  if (input.productionRecords.length > 0) {
    entries.push({
      id: `ENTRY-${journal.day}-PRODUCTION`,
      at: at(11),
      section: 'PRODUCTION',
      label: 'Production du service',
      detail: `${journal.production.remainingQuantity} portion(s) en invendu suivi, ${journal.production.lostQuantity} en perte déclarée. Aucune revente automatique.`,
      amountCents: null,
      quantity: journal.production.producedQuantity,
      tone: journal.production.lostQuantity > 0 ? 'WARNING' : 'NEUTRAL'
    })
  }

  for (const count of input.stockCounts) {
    const unexplained = unexplainedStockLines(count)
    if (unexplained.length === 0) {
      continue
    }
    const value = unexplained.reduce((total, line) => {
      assertCents(line.estimatedValueCents, 'Valeur estimée d un écart')
      return total + line.estimatedValueCents
    }, 0)
    entries.push({
      id: `ENTRY-${count.id}`,
      at: count.countedAt,
      section: 'STOCK',
      label: 'Écart d inventaire',
      detail: 'Valeur estimée à partir du coût des ingrédients, pas une perte confirmée.',
      amountCents: value,
      quantity: unexplained.length,
      tone: 'WARNING'
    })
  }

  return entries
}
