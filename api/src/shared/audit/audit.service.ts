import { Prisma, type PrismaClient } from '../../../generated/prisma/client'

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

type Db = PrismaClient | Prisma.TransactionClient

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

/** Écrit dans le client ou la transaction fournie : l'audit suit la même unité de travail. */
export async function recordAuditWith(db: Db, entry: AuditEntry): Promise<void> {
  await db.auditLog.create({ data: toData(entry) })
}

export async function recordAuditInTx(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
  await recordAuditWith(tx, entry)
}
