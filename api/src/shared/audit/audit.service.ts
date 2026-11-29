import { Prisma } from '../../../generated/prisma/client'
import { prisma } from '../../infrastructure/database/prisma'

export interface AuditEntry {
  tenantId?: string
  actorId?: string
  action: string
  entityType: string
  entityId: string
  before?: unknown
  after?: unknown
  ipAddress?: string
  userAgent?: string
}

function toData(entry: AuditEntry): Prisma.AuditLogUncheckedCreateInput {
  return {
    tenantId: entry.tenantId,
    actorId: entry.actorId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    before: entry.before === undefined ? undefined : (entry.before as Prisma.InputJsonValue),
    after: entry.after === undefined ? undefined : (entry.after as Prisma.InputJsonValue),
    ipAddress: entry.ipAddress,
    userAgent: entry.userAgent
  }
}

export async function recordAudit(entry: AuditEntry): Promise<void> {
  await prisma.auditLog.create({ data: toData(entry) })
}

export async function recordAuditInTx(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
  await tx.auditLog.create({ data: toData(entry) })
}
