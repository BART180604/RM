import { randomUUID } from 'node:crypto'
import { Prisma } from '../../../generated/prisma/client'
import { prisma } from '../database/prisma'

export interface OutboxEventInput {
  tenantId?: string
  aggregateType: string
  aggregateId: string
  type: string
  payload: Record<string, unknown>
  version?: number
}

function toData(event: OutboxEventInput): Prisma.OutboxEventUncheckedCreateInput {
  return {
    tenantId: event.tenantId,
    aggregateType: event.aggregateType,
    aggregateId: event.aggregateId,
    type: event.type,
    version: event.version ?? 1,
    payload: event.payload as Prisma.InputJsonValue,
    idempotencyKey: randomUUID()
  }
}

export async function commitWithOutbox<T>(
  work: (tx: Prisma.TransactionClient) => Promise<{ result: T; events: OutboxEventInput[] }>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const outcome = await work(tx)
    for (const event of outcome.events) {
      await tx.outboxEvent.create({ data: toData(event) })
    }
    return outcome.result
  })
}
