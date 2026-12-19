import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'

type Db = PrismaClient | Prisma.TransactionClient
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx, recordAuditWith } from '../../shared/audit/audit.service'
import { seedTenantSystemRoles } from '../database/seed-system'
import type {
  MembershipRecord,
  MembershipReactivation,
  MembershipRevocation,
  MembershipRoleChange,
  MembershipSuspension,
  UserInvitationDraft,
  UserInvitationResult,
  UserProfileUpdate
} from '../../modules/users/users.types'

export interface UserRepository {
  findMembershipById(tenantId: string, membershipId: string): Promise<MembershipRecord | null>
  countActiveOwners(tenantId: string): Promise<number>
  findUserIdentityById(tenantId: string, userId: string): Promise<{ id: string; name: string; email: string | null; phone: string | null } | null>
  listUserIdentities(tenantId: string): Promise<Array<{ email: string | null; phone: string | null }>>
  invite(draft: UserInvitationDraft): Promise<UserInvitationResult>
  updateProfile(tenantId: string, userId: string, update: UserProfileUpdate): Promise<void>
  suspendMembership(tenantId: string, membershipId: string, _suspension: MembershipSuspension): Promise<void>
  reactivateMembership(tenantId: string, membershipId: string, _reactivation: MembershipReactivation): Promise<void>
  revokeMembership(tenantId: string, membershipId: string, revocation: MembershipRevocation): Promise<void>
  changeMembershipRole(tenantId: string, membershipId: string, change: MembershipRoleChange): Promise<void>
}

function toMembership(row: {
  id: string
  tenantId: string
  userId: string
  establishmentId: string | null
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED'
  revokedAt: Date | null
  role: { name: string }
}): MembershipRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    establishmentId: row.establishmentId,
    role: row.role.name as MembershipRecord['role'],
    status: row.status,
    revokedAt: row.revokedAt
  }
}

export function createPrismaUserRepository(db: Db): UserRepository {
  return {
    async findMembershipById(tenantId, membershipId) {
      const row = await db.membership.findFirst({
        where: { id: membershipId, tenantId },
        include: { role: { select: { name: true } } }
      })
      return row ? toMembership(row) : null
    },

    async countActiveOwners(tenantId) {
      return db.membership.count({ where: { tenantId, status: 'ACTIVE', role: { name: 'OWNER' } } })
    },

    async findUserIdentityById(tenantId, userId) {
      const membership = await db.membership.findFirst({
        where: { tenantId, userId },
        select: { user: { select: { id: true, name: true, email: true, phone: true } } }
      })
      return membership?.user ?? null
    },

    async listUserIdentities(tenantId) {
      const rows = await db.membership.findMany({
        where: { tenantId },
        select: { user: { select: { email: true, phone: true } } }
      })
      return rows.map((row) => row.user)
    },

    async invite(draft) {
      try {
        return await db.$transaction(async (tx) => {
          await seedTenantSystemRoles(tx, draft.tenantId)
          const role = await tx.role.findUnique({
            where: { tenantId_name: { tenantId: draft.tenantId, name: draft.role } },
            select: { id: true }
          })
          if (!role) throw fail.notFound('Rôle introuvable')

          if (draft.establishmentId) {
            const establishment = await tx.establishment.findFirst({
              where: { id: draft.establishmentId, tenantId: draft.tenantId },
              select: { id: true }
            })
            if (!establishment) throw fail.tenantMismatch()
          }

          let user = draft.email
            ? await tx.user.findUnique({ where: { email: draft.email }, select: { id: true, email: true, phone: true } })
            : null
          if (!user && draft.phone) {
            user = await tx.user.findUnique({ where: { phone: draft.phone }, select: { id: true, email: true, phone: true } })
          }

          let activationRequired = false
          if (!user) {
            const unusableHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10)
            user = await tx.user.create({
              data: {
                name: draft.name,
                email: draft.email,
                phone: draft.phone,
                passwordHash: unusableHash,
                mustChangePassword: true,
                activationTokenHash: draft.activationTokenHash,
                activationExpiresAt: draft.activationExpiresAt,
                isDisabled: false
              },
              select: { id: true, email: true, phone: true }
            })
            activationRequired = true
          } else {
            if (draft.email && user.email && draft.email !== user.email) throw fail.conflict('Un utilisateur porte déjà cet e-mail')
            if (draft.phone && user.phone && draft.phone !== user.phone) throw fail.conflict('Un utilisateur porte déjà ce téléphone')
          }

          const existingMembership = await tx.membership.findFirst({
            where: { tenantId: draft.tenantId, userId: user.id, establishmentId: draft.establishmentId, roleId: role.id },
            select: { id: true, status: true }
          })
          if (existingMembership && existingMembership.status !== 'REVOKED') {
            throw fail.conflict('Cette appartenance existe déjà')
          }
          if (existingMembership) {
            await tx.membership.update({ where: { id: existingMembership.id }, data: { status: 'ACTIVE', revokedAt: null } })
            await recordAuditInTx(tx, {
              tenantId: draft.tenantId,
              actorId: draft.invitedByUserId,
              action: 'MEMBERSHIP_REACTIVATED_BY_INVITATION',
              entityType: 'Membership',
              entityId: existingMembership.id,
              after: { userId: user.id, role: draft.role, status: 'ACTIVE' }
            })
            return { id: existingMembership.id, userId: user.id, activationRequired }
          }

          const membership = await tx.membership.create({
            data: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId,
              userId: user.id,
              roleId: role.id,
              status: 'ACTIVE'
            },
            select: { id: true }
          })
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.invitedByUserId,
            action: 'MEMBERSHIP_INVITED',
            entityType: 'Membership',
            entityId: membership.id,
            after: {
              userId: user.id,
              role: draft.role,
              establishmentId: draft.establishmentId,
              activationRequired
            }
          })
          return { id: membership.id, userId: user.id, activationRequired }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un utilisateur porte déjà cet identifiant')
        }
        throw error
      }
    },

    async updateProfile(tenantId, userId, update) {
      const owned = await db.membership.findFirst({ where: { tenantId, userId }, select: { id: true } })
      if (!owned) throw fail.tenantMismatch()
      try {
        await db.user.update({ where: { id: userId }, data: { name: update.name, email: update.email, phone: update.phone } })
        await recordAuditWith(db, {
          tenantId,
          action: 'USER_PROFILE_UPDATED',
          entityType: 'User',
          entityId: userId,
          after: { name: update.name, email: update.email, phone: update.phone }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un utilisateur porte déjà cet identifiant')
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          throw fail.notFound('Utilisateur introuvable')
        }
        throw error
      }
    },

    async suspendMembership(tenantId, membershipId, suspension) {
      const result = await db.membership.updateMany({ where: { id: membershipId, tenantId, status: 'ACTIVE' }, data: { status: 'SUSPENDED' } })
      if (result.count === 0) throw fail.notFound('Appartenance introuvable')
      await recordAuditWith(db, {
        tenantId,
        actorId: suspension.suspendedByUserId,
        action: 'MEMBERSHIP_SUSPENDED',
        entityType: 'Membership',
        entityId: membershipId,
        before: { status: 'ACTIVE' },
        after: { status: 'SUSPENDED', reason: suspension.reason }
      })
    },
    async reactivateMembership(tenantId, membershipId, reactivation) {
      const result = await db.membership.updateMany({ where: { id: membershipId, tenantId, status: 'SUSPENDED' }, data: { status: 'ACTIVE', revokedAt: null } })
      if (result.count === 0) throw fail.notFound('Appartenance introuvable')
      await recordAuditWith(db, {
        tenantId,
        actorId: reactivation.reactivatedByUserId,
        action: 'MEMBERSHIP_REACTIVATED',
        entityType: 'Membership',
        entityId: membershipId,
        before: { status: 'SUSPENDED' },
        after: { status: 'ACTIVE' }
      })
    },
    async revokeMembership(tenantId, membershipId, revocation) {
      const result = await db.membership.updateMany({
        where: { id: membershipId, tenantId },
        data: { status: 'REVOKED', revokedAt: revocation.revokedAt }
      })
      if (result.count === 0) throw fail.notFound('Appartenance introuvable')
      await recordAuditWith(db, {
        tenantId,
        actorId: revocation.revokedByUserId,
        action: 'MEMBERSHIP_REVOKED',
        entityType: 'Membership',
        entityId: membershipId,
        after: { status: 'REVOKED', reason: revocation.reason, revokedAt: revocation.revokedAt.toISOString() }
      })
    },
    async changeMembershipRole(tenantId, membershipId, change) {
      await db.$transaction(async (tx) => {
        const membership = await tx.membership.findFirst({ where: { id: membershipId, tenantId }, select: { id: true } })
        if (!membership) throw fail.notFound('Appartenance introuvable')
        const role = await tx.role.findUnique({
          where: { tenantId_name: { tenantId, name: change.role } },
          select: { id: true }
        })
        if (!role) throw fail.notFound('Rôle introuvable')
        await tx.membership.update({ where: { id: membershipId }, data: { roleId: role.id } })
        await recordAuditInTx(tx, {
          tenantId,
          actorId: change.changedByUserId,
          action: 'MEMBERSHIP_ROLE_CHANGED',
          entityType: 'Membership',
          entityId: membershipId,
          before: { role: change.previousRole },
          after: { role: change.role, reason: change.reason }
        })
      })
    }
  }
}
