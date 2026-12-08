export const PAYMENT_METHODS = ['CASH', 'MOBILE_MONEY', 'CARD', 'OTHER'] as const
export const PAYMENT_STATUSES = ['PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED'] as const
export const REFUND_STATUSES = ['PENDING', 'CONFIRMED', 'FAILED'] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export type RefundStatus = (typeof REFUND_STATUSES)[number]

export interface RecordPaymentInput {
  orderId: string
  method: PaymentMethod
  amountCents: number
  providerReference?: string
  idempotencyKey: string
}

export interface PaymentContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface PaymentDraft {
  tenantId: string
  establishmentId: string
  orderId: string
  cashSessionId: null
  method: PaymentMethod
  amountCents: number
  status: 'PENDING'
  providerReference: string | null
  confirmedAt: null
  createdByUserId: string
  createdAt: Date
  idempotencyKey: string
}

export interface PaymentStateRecord {
  id: string
  orderId: string
  status: PaymentStatus
  method: PaymentMethod
  amountCents: number
  providerReference: string | null
}

export interface PaymentConfirmationInput {
  providerVerified: boolean
  providerReference?: string
}

export interface PaymentConfirmation {
  status: 'CONFIRMED'
  providerReference: string | null
  confirmedAt: Date
  confirmedByUserId: string
}

export interface PaymentCancellation {
  status: 'CANCELLED'
  reason: string
  cancelledAt: Date
  cancelledByUserId: string
}

export interface RefundInput {
  paymentId: string
  amountCents: number
  reason: string
  idempotencyKey: string
}

export interface RefundDraft {
  tenantId: string
  paymentId: string
  orderId: string
  amountCents: number
  reason: string
  status: 'PENDING'
  providerReference: null
  createdByUserId: string
  createdAt: Date
  idempotencyKey: string
}

export interface RefundStateRecord {
  id: string
  paymentId: string
  orderId: string
  status: RefundStatus
  amountCents: number
  providerReference: string | null
}

export interface RefundConfirmation {
  status: 'CONFIRMED'
  providerReference: string | null
  confirmedAt: Date
  confirmedByUserId: string
}

export interface PaymentPersistencePort {
  createPayment(draft: PaymentDraft): Promise<{ id: string }>
  createRefund(draft: RefundDraft): Promise<{ id: string }>
}
