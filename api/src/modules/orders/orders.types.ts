import type { Currency } from '../../shared/utils/money'

export const ORDER_STATES = ['DRAFT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const
export const PREPARATION_STATES = ['TO_PREPARE', 'PREPARING', 'PARTIALLY_READY', 'READY'] as const
export const FULFILMENT_STATES = ['TO_HAND_OVER', 'HANDED_OVER', 'TO_ASSIGN', 'EN_ROUTE', 'DELIVERED', 'INCIDENT'] as const
export const PAYMENT_STATES = ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'] as const
export const ORDER_CHANNELS = ['ON_SITE', 'TAKEAWAY', 'DELIVERY', 'PREORDER'] as const
export const TRANSITION_DIMENSIONS = ['ORDER', 'PREPARATION', 'FULFILMENT'] as const

export type OrderState = (typeof ORDER_STATES)[number]
export type PreparationState = (typeof PREPARATION_STATES)[number]
export type FulfilmentState = (typeof FULFILMENT_STATES)[number]
export type PaymentState = (typeof PAYMENT_STATES)[number]
export type OrderChannel = (typeof ORDER_CHANNELS)[number]
export type TransitionDimension = (typeof TRANSITION_DIMENSIONS)[number]

export interface OrderOptionInput {
  groupName: string
  optionName: string
  priceDeltaCents: number
}

export interface OrderLineInput {
  productId?: string
  productNameSnapshot: string
  variantNameSnapshot?: string
  unitPriceCents: number
  quantity: number
  instruction?: string
  options: readonly OrderOptionInput[]
}

export interface CreateOrderInput {
  channel: OrderChannel
  requestedFor?: string
  notes?: string
  lines: readonly OrderLineInput[]
  discountCents?: number
  taxCents?: number
  tipCents?: number
  idempotencyKey: string
}

export interface OrderCreationContext {
  tenantId: string
  establishmentId: string | null
  /** Nul pour une commande passée depuis le site public, sans compte. */
  userId: string | null
}

export interface OrderOptionSnapshot {
  groupNameSnapshot: string
  optionNameSnapshot: string
  priceDeltaCents: number
}

export interface OrderLineSnapshot {
  productId: string | null
  productNameSnapshot: string
  variantNameSnapshot: string | null
  unitPriceCents: number
  quantity: number
  instruction: string | null
  options: readonly OrderOptionSnapshot[]
  lineTotalCents: number
}

export interface OrderTotals {
  subtotalCents: number
  discountCents: number
  taxCents: number
  tipCents: number
  totalCents: number
}

export interface OrderStateBundle {
  orderState: OrderState
  preparationState: PreparationState
  fulfilmentState: FulfilmentState
  paymentState: PaymentState
}

export interface OrderDraft extends OrderTotals {
  tenantId: string
  establishmentId: string
  createdByUserId: string | null
  channel: OrderChannel
  requestedFor: string | null
  notes: string | null
  currency: Currency
  idempotencyKey: string
  lines: readonly OrderLineSnapshot[]
  states: OrderStateBundle
  /** Renseigné pour une commande du site public : contact client et suivi. */
  customerName?: string | null
  customerPhone?: string | null
  trackingTokenHash?: string | null
  trackingExpiresAt?: Date | null
  source?: 'INTERNAL' | 'PUBLIC_SITE'
}

export interface OrderSummary {
  id: string
  number: number
  channel: OrderChannel
  states: OrderStateBundle
  totalCents: number
  createdAt: Date
  customerName: string | null
}

export interface OrderDetail extends OrderSummary {
  requestedFor: Date | null
  notes: string | null
  lines: Array<{
    id: string
    name: string
    quantity: number
    unitPriceCents: number
    lineTotalCents: number
    options: Array<{
      groupName: string
      optionName: string
      priceDeltaCents: number
    }>
  }>
}

export interface PublicOrderLineInput {
  productId: string
  quantity: number
  optionIds?: readonly string[]
  instruction?: string
}

export interface PublicOrderInput {
  channel: OrderChannel
  customerName: string
  customerPhone: string
  tableLabel?: string
  deliveryAddress?: string
  notes?: string
  requestedFor?: string
  lines: readonly PublicOrderLineInput[]
  idempotencyKey: string
}

export interface PublicCatalogOption {
  id: string
  name: string
  priceDeltaCents: number
  isAvailable: boolean
}

export interface PublicCatalogGroup {
  id: string
  name: string
  isRequired: boolean
  minSelections: number
  maxSelections: number
  options: readonly PublicCatalogOption[]
}

export interface PublicCatalogProduct {
  id: string
  name: string
  priceCents: number
  groups: readonly PublicCatalogGroup[]
}

export interface PublicOrderTrackingView extends PublicOrderTracking {
  currency: string
}

export interface PublicOrderTracking {
  id: string
  number: number
  channel: OrderChannel
  states: OrderStateBundle
  totalCents: number
  requestedFor: Date | null
  createdAt: Date
  lines: readonly {
    name: string
    quantity: number
    lineTotalCents: number
  }[]
}

export interface OrderStatusHistoryDraft {
  dimension: TransitionDimension
  fromState: string | null
  toState: string
  reason: string
  actorId: string
  createdAt: Date
}

export interface TransitionInput {
  dimension: TransitionDimension
  toState: string
  reason: string
}

export interface OrderTransitionResult {
  next: OrderStateBundle
  history: OrderStatusHistoryDraft
}

export interface OrderPersistencePort {
  create(draft: OrderDraft): Promise<{ id: string }>
}
