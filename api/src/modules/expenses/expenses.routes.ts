import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import { expenseCancellationSchema, recordExpenseSchema } from './expenses.schema'
import type { ExpenseCancellationInput, RecordExpenseInput } from './expenses.types'

export interface ExpenseRoutesDependencies {
  recordExpense(
    input: RecordExpenseInput,
    context: TenantContext
  ): Promise<{ id: string }>
  cancelExpense(
    expenseId: string,
    input: ExpenseCancellationInput,
    context: TenantContext
  ): Promise<void>
}

export async function expenseRoutes(
  app: FastifyInstance,
  deps: ExpenseRoutesDependencies
): Promise<void> {
  app.post(
    '/expenses',
    { preHandler: [authenticate, requirePermissionFor('expenses:record')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(recordExpenseSchema, request.body)
      const result = await deps.recordExpense(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/expenses/:id/cancellation',
    { preHandler: [authenticate, requirePermissionFor('expenses:record')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(expenseCancellationSchema, request.body)
      await deps.cancelExpense(id, body, context)
      return reply.code(204).send()
    }
  )
}
