import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import type {
  CustomerAnonymization,
  CustomerDraft,
  CustomerPersistencePort,
  CustomerStateRecord,
  CustomerUpdate
} from '../../modules/customers/customers.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface CustomerRepository extends CustomerPersistencePort {
  findCustomer(tenantId: string, customerId: string): Promise<CustomerStateRecord | null>
  listPhones(tenantId: string, excludeCustomerId?: string): Promise<string[]>
  listCustomers(tenantId: string): Promise<CustomerStateRecord[]>
  countOrders(tenantId: string, customerId: string): Promise<number>
}

const recordSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  preferences: true,
  anonymizedAt: true,
  _count: { select: { orders: true } }
} as const

function toRecord(row: {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  preferences: string | null
  anonymizedAt: Date | null
  _count: { orders: number }
}): CustomerStateRecord {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    preferences: row.preferences,
    anonymizedAt: row.anonymizedAt,
    hasOrders: row._count.orders > 0
  }
}

export function createPrismaCustomerRepository(db: Db): CustomerRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findCustomer(tenantId, customerId) {
      const row = await db.customer.findFirst({
        where: { id: customerId, tenantId },
        select: recordSelect
      })
      return row ? toRecord(row) : null
    },

    async listPhones(tenantId, excludeCustomerId) {
      const rows = await db.customer.findMany({
        where: {
          tenantId,
          phone: { not: null },
          ...(excludeCustomerId === undefined ? {} : { id: { not: excludeCustomerId } })
        },
        select: { phone: true }
      })
      return rows
        .map((row) => row.phone)
        .filter((phone): phone is string => phone !== null)
    },

    async listCustomers(tenantId) {
      const rows = await db.customer.findMany({
        where: { tenantId },
        select: recordSelect,
        orderBy: { createdAt: 'desc' }
      })
      return rows.map(toRecord)
    },

    async countOrders(tenantId, customerId) {
      return db.order.count({ where: { tenantId, customerId } })
    },

    async create(draft: CustomerDraft) {
      return transact(async (tx) => {
        if (draft.establishmentId !== null) {
          const establishment = await tx.establishment.findFirst({
            where: { id: draft.establishmentId, tenantId: draft.tenantId },
            select: { id: true }
          })
          if (!establishment) throw fail.tenantMismatch()
        }
        const customer = await tx.customer.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            name: draft.name,
            phone: draft.phone,
            email: draft.email,
            preferences: draft.preferences,
            createdById: draft.createdByUserId,
            createdAt: draft.createdAt
          },
          select: { id: true }
        })
        return { id: customer.id }
      })
    },

    async update(tenantId, customerId, update: CustomerUpdate) {
      const updated = await db.customer.updateMany({
        where: { id: customerId, tenantId, anonymizedAt: null },
        data: {
          name: update.name,
          phone: update.phone,
          email: update.email,
          preferences: update.preferences,
          updatedAt: update.updatedAt
        }
      })
      if (updated.count === 0) {
        throw fail.conflict('Le client a changé ou a été anonymisé')
      }
    },

    async anonymize(tenantId, customerId, anonymization: CustomerAnonymization) {
      const updated = await db.customer.updateMany({
        where: { id: customerId, tenantId, anonymizedAt: null },
        data: {
          name: null,
          phone: null,
          email: null,
          preferences: null,
          anonymizedAt: anonymization.anonymizedAt,
          anonymizedById: anonymization.anonymizedByUserId,
          anonymizationReason: anonymization.reason
        }
      })
      if (updated.count === 0) {
        throw fail.conflict('Le client est déjà anonymisé')
      }
    }
  }
}
