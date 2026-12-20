import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import type {
  AuthRepository,
  AuthenticatedUser,
  NewSessionInput,
  NewUserInput,
  RefreshSessionRecord,
  UserMembership
} from '../../modules/identity/identity.types'
import { seedTenantSystemRoles } from '../database/seed-system'

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function slugify(value: string): string {
  const base = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return base.length >= 2 ? base : 'restaurant'
}

async function uniqueTenantSlug(tx: Prisma.TransactionClient, name: string): Promise<string> {
  const root = slugify(name)
  let candidate = root
  for (let index = 0; index < 50; index += 1) {
    const found = await tx.tenant.findUnique({ where: { slug: candidate }, select: { id: true } })
    if (!found) return candidate
    candidate = `${root}-${index + 2}`
  }
  return `${root}-${Date.now()}`
}

function toMembership(row: {
  tenantId: string
  establishmentId: string | null
  role: { name: string }
  tenant: { name: string; slug: string }
}): UserMembership {
  return {
    tenantId: row.tenantId,
    establishmentId: row.establishmentId,
    roles: [row.role.name],
    tenantName: row.tenant.name,
    tenantSlug: row.tenant.slug
  }
}

async function loadUser(db: PrismaClient, where: { id: string } | { email: string }): Promise<AuthenticatedUser | null> {
  const user = await db.user.findUnique({
    where,
    include: {
      memberships: {
        where: { status: 'ACTIVE' },
        include: { role: { select: { name: true } }, tenant: { select: { name: true, slug: true } } }
      }
    }
  })
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    passwordHash: user.passwordHash,
    isDisabled: user.isDisabled,
    memberships: user.memberships.map(toMembership)
  }
}

export async function ensurePreviewOwner(
  db: PrismaClient,
  emailRaw: string | undefined,
  password: string | undefined,
  hashPassword: (password: string) => Promise<string>
): Promise<void> {
  if (!emailRaw || !password) return
  const email = normalizeEmail(emailRaw)
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } })
  if (existing) return
  const name = "Le Jardin d'Or"
  await db.$transaction(async (tx) => {
    const already = await tx.user.findUnique({ where: { email }, select: { id: true } })
    if (already) return
    const tenantId = '33333333-3333-4333-8333-333333333333'
    const establishmentId = '44444444-4444-4444-8444-444444444444'
    const userId = '77777777-7777-4777-8777-777777777777'
    await tx.tenant.upsert({
      where: { id: tenantId },
      update: {},
      create: { id: tenantId, name, slug: 'jardin-dor', currency: 'XOF', timezone: 'Africa/Porto-Novo' }
    })
    await tx.establishment.upsert({
      where: { id: establishmentId },
      update: {},
      create: { id: establishmentId, tenantId, name, isActive: true }
    })
    await seedTenantSystemRoles(tx, tenantId)
    const ownerRole = await tx.role.findUnique({ where: { tenantId_name: { tenantId, name: 'OWNER' } }, select: { id: true } })
    if (!ownerRole) throw fail.internal('Rôle OWNER introuvable')
    await tx.user.create({
      data: {
        id: userId,
        name,
        email,
        passwordHash: await hashPassword(password),
        isDisabled: false
      }
    })
    await tx.membership.create({
      data: { tenantId, establishmentId, userId, roleId: ownerRole.id, status: 'ACTIVE' }
    })
  })
}

export function createPrismaAuthRepository(db: PrismaClient): AuthRepository {
  return {
    async findUserByEmail(email: string): Promise<AuthenticatedUser | null> {
      return loadUser(db, { email: normalizeEmail(email) })
    },

    async findUserById(id: string): Promise<AuthenticatedUser | null> {
      return loadUser(db, { id })
    },

    async createUser(input: NewUserInput): Promise<AuthenticatedUser> {
      const email = normalizeEmail(input.email)
      try {
        return await db.$transaction(async (tx) => {
          const existing = await tx.user.findUnique({ where: { email }, select: { id: true } })
          if (existing) {
            throw fail.conflict('Un compte utilise déjà cet e-mail')
          }

          const tenantId = input.tenantId
          const slug = await uniqueTenantSlug(tx, input.tenantName)
          await tx.tenant.create({
            data: {
              id: tenantId,
              name: input.tenantName.trim(),
              slug,
              currency: 'XOF',
              timezone: 'Africa/Porto-Novo'
            }
          })

          const establishment = await tx.establishment.create({
            data: {
              tenantId,
              name: input.tenantName.trim(),
              isActive: true
            },
            select: { id: true }
          })

          await seedTenantSystemRoles(tx, tenantId)
          const ownerRole = await tx.role.findUnique({
            where: { tenantId_name: { tenantId, name: 'OWNER' } },
            select: { id: true, name: true }
          })
          if (!ownerRole) {
            throw fail.internal('Rôle OWNER introuvable après initialisation')
          }

          const user = await tx.user.create({
            data: {
              id: input.id,
              name: input.tenantName.trim(),
              email,
              passwordHash: input.passwordHash,
              mustChangePassword: false,
              isDisabled: false
            }
          })

          await tx.membership.create({
            data: {
              tenantId,
              establishmentId: establishment.id,
              userId: user.id,
              roleId: ownerRole.id,
              status: 'ACTIVE'
            }
          })

          return {
            id: user.id,
            email: user.email,
            phone: user.phone,
            passwordHash: user.passwordHash,
            isDisabled: user.isDisabled,
            memberships: [
              {
                tenantId,
                establishmentId: establishment.id,
                roles: ['OWNER'],
                tenantName: input.tenantName.trim()
              }
            ]
          }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un compte utilise déjà cet e-mail')
        }
        throw error
      }
    },

    async createSession(input: NewSessionInput): Promise<void> {
      await db.session.create({
        data: {
          id: input.id,
          userId: input.userId,
          refreshTokenHash: input.refreshTokenHash,
          expiresAt: input.expiresAt,
          userAgent: input.userAgent ?? null,
          ipAddress: input.ipAddress ?? null
        }
      })
    },

    async findSessionByRefreshHash(hash: string): Promise<RefreshSessionRecord | null> {
      const session = await db.session.findUnique({ where: { refreshTokenHash: hash } })
      if (!session) return null
      return {
        id: session.id,
        userId: session.userId,
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt
      }
    },

    async revokeSession(sessionId: string, revokedAt: Date): Promise<void> {
      await db.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt } })
    },

    async findInvitation(tokenHash: string, now: Date): Promise<{ userId: string } | null> {
      const user = await db.user.findFirst({
        where: {
          activationTokenHash: tokenHash,
          activationExpiresAt: { gt: now },
          isDisabled: false
        },
        select: { id: true }
      })
      return user ? { userId: user.id } : null
    },

    async activateInvitation(
      userId: string,
      tokenHash: string,
      passwordHash: string,
      now: Date
    ): Promise<AuthenticatedUser | null> {
      const updated = await db.user.updateMany({
        where: {
          id: userId,
          activationTokenHash: tokenHash,
          activationExpiresAt: { gt: now },
          isDisabled: false
        },
        data: {
          passwordHash,
          mustChangePassword: false,
          activationTokenHash: null,
          activationExpiresAt: null
        }
      })
      if (updated.count === 0) return null
      return loadUser(db, { id: userId })
    }
  }
}
