export const REPORT_ORDER_STATES = ['DRAFT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const
export const REPORT_PAYMENT_METHODS = ['CASH', 'MOBILE_MONEY', 'CARD', 'OTHER'] as const
export const REPORT_PAYMENT_STATES = ['PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED'] as const
export const REPORT_REFUND_STATES = ['PENDING', 'CONFIRMED', 'FAILED'] as const
export const REPORT_CASH_STATES = ['OPEN', 'CLOSED'] as const
export const JOURNAL_SECTIONS = [
  'ORDERS',
  'PAYMENTS',
  'CASH',
  'PRODUCTION',
  'STOCK'
] as const
export const ALERT_TONES = ['NEUTRAL', 'SUCCESS', 'WARNING', 'DANGER'] as const

export type ReportOrderState = (typeof REPORT_ORDER_STATES)[number]
export type ReportPaymentMethod = (typeof REPORT_PAYMENT_METHODS)[number]
export type ReportPaymentState = (typeof REPORT_PAYMENT_STATES)[number]
export type ReportRefundState = (typeof REPORT_REFUND_STATES)[number]
export type ReportCashState = (typeof REPORT_CASH_STATES)[number]
export type JournalSection = (typeof JOURNAL_SECTIONS)[number]
export type AlertTone = (typeof ALERT_TONES)[number]

export interface ReportOrder {
  id: string
  createdAt: Date
  orderState: ReportOrderState
  totalCents: number
}

export interface ReportPayment {
  id: string
  createdAt: Date
  method: ReportPaymentMethod
  status: ReportPaymentState
  amountCents: number
}

export interface ReportRefund {
  id: string
  createdAt: Date
  status: ReportRefundState
  amountCents: number
}

export interface ReportCashSession {
  id: string
  openedAt: Date
  closedAt: Date | null
  state: ReportCashState
  expectedAmountCents: number
  countedAmountCents: number | null
  varianceCents: number | null
  varianceReason: string | null
}

export interface ReportProductionRecord {
  id: string
  serviceDate: string
  producedQuantity: number
  soldQuantity: number
  remainingQuantity: number
  lostQuantity: number
}

export interface ReportStockCountLine {
  theoreticalBaseUnits: number
  countedBaseUnits: number
  estimatedValueCents: number
  reason: string | null
}

export interface ReportStockCount {
  id: string
  countedAt: Date
  lines: readonly ReportStockCountLine[]
}

export interface ServiceJournalInput {
  timeZone: string
  orders: readonly ReportOrder[]
  payments: readonly ReportPayment[]
  refunds: readonly ReportRefund[]
  cashSessions: readonly ReportCashSession[]
  productionRecords: readonly ReportProductionRecord[]
  stockCounts: readonly ReportStockCount[]
}

export interface PaymentMethodSummary {
  method: ReportPaymentMethod
  confirmedCents: number
  pendingCents: number
}

export interface JournalAlert {
  code: string
  label: string
  detail: string
  tone: AlertTone
}

export interface JournalEntry {
  id: string
  at: Date
  section: JournalSection
  label: string
  detail: string
  amountCents: number | null
  quantity: number | null
  tone: AlertTone
}

export interface ServiceJournal {
  day: string
  timeZone: string
  completeness: {
    orders: boolean
    payments: boolean
    cash: boolean
    production: boolean
    stock: boolean
  }
  orders: {
    confirmed: number
    completed: number
    cancelled: number
    drafts: number
    confirmedValueCents: number
  }
  payments: {
    confirmedCents: number
    pendingCents: number
    failedCents: number
    cancelledCents: number
    refundedCents: number
    netConfirmedCents: number
    byMethod: readonly PaymentMethodSummary[]
  }
  cash: {
    open: number
    closed: number
    unexplainedVariances: number
    varianceCents: number
  }
  production: {
    producedQuantity: number
    soldQuantity: number
    remainingQuantity: number
    lostQuantity: number
  }
  stock: {
    unexplainedLines: number
    estimatedVarianceValueCents: number
  }
  alerts: readonly JournalAlert[]
  entries: readonly JournalEntry[]
}

export interface AnalyticsContext {
  tenantId: string
  establishmentId: string
  userId: string
}

export interface ServiceJournalReader {
  read(input: {
    tenantId: string
    establishmentId: string
    timeZone: string
    day: string
  }): Promise<ServiceJournalInput>
}
