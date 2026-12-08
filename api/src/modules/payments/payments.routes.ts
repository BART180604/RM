import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  paymentCancellationSchema,
  paymentConfirmationSchema,
  recordPaymentSchema,
  refundConfirmationSchema,
  refundSchema
} from './payments.schema'
import type {
  PaymentConfirmationInput,
  RecordPaymentInput,
  RefundInput
} from './payments.types'

export interface PaymentRoutesDependencies {
  recordPayment(input: RecordPaymentInput, context: TenantContext): Promise<{ id: string }>
  confirmPayment(
    paymentId: string,
    input: PaymentConfirmationInput,
    context: TenantContext
  ): Promise<void>
  cancelPayment(
    paymentId: string,
    input: { reason: string },
    context: TenantContext
  ): Promise<void>
  refundPayment(
    paymentId: string,
    input: Omit<RefundInput, 'paymentId'>,
    context: TenantContext
  ): Promise<{ id: string }>
  confirmRefund(
    paymentId: string,
    refundId: string,
    input: PaymentConfirmationInput,
    context: TenantContext
  ): Promise<void>
}

export async function paymentRoutes(
  app: FastifyInstance,
  deps: PaymentRoutesDependencies
): Promise<void> {
  app.post(
    '/orders/:id/payments',
    { preHandler: [authenticate, requirePermissionFor('payments:record')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(recordPaymentSchema.omit({ orderId: true }), request.body)
      const result = await deps.recordPayment({ ...body, orderId: id }, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/payments/:id/confirmation',
    { preHandler: [authenticate, requirePermissionFor('payments:confirm')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(paymentConfirmationSchema, request.body)
      await deps.confirmPayment(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/payments/:id/cancellation',
    { preHandler: [authenticate, requirePermissionFor('payments:record')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(paymentCancellationSchema, request.body)
      await deps.cancelPayment(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/payments/:id/refunds',
    { preHandler: [authenticate, requirePermissionFor('payments:refund')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(refundSchema.omit({ paymentId: true }), request.body)
      const result = await deps.refundPayment(id, body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/payments/:id/refunds/:refundId/confirmation',
    { preHandler: [authenticate, requirePermissionFor('payments:refund')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const params = parseOrThrow(
        idParamSchema.extend({ refundId: idParamSchema.shape.id }),
        request.params
      )
      const body = parseOrThrow(refundConfirmationSchema, request.body)
      await deps.confirmRefund(params.id, params.refundId, body, context)
      return reply.code(204).send()
    }
  )
}
