export const CASH_SESSION_STATES = ['OPEN', 'CLOSED'] as const

export type CashSessionState = (typeof CASH_SESSION_STATES)[number]

export interface OpenCashSessionInput {
  openingAmountCents: number
}

export interface CashContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface CashSessionDraft {
  tenantId: string
  establishmentId: string
  openedByUserId: string
  openingAmountCents: number
  status: 'OPEN'
  openedAt: Date
}

export interface CashSessionRecord {
  id: string
  status: CashSessionState
  openingAmountCents: number
  openedAt: Date
  closedAt: Date | null
}

export interface CashFlowInput {
  openingAmountCents: number
  confirmedCashPaymentsCents: number
  confirmedCashRefundsCents: number
  cashExpensesCents: number
}

export interface CloseCashSessionInput {
  countedAmountCents: number
  reason?: string
}

export interface CashClosure {
  expectedAmountCents: number
  countedAmountCents: number
  varianceCents: number
  varianceReason: string | null
  status: 'CLOSED'
  closedAt: Date
  closedByUserId: string
}

export interface CashPersistencePort {
  openSession(draft: CashSessionDraft): Promise<{ id: string }>
  closeSession(sessionId: string, closure: CashClosure): Promise<void>
}
