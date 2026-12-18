/**
 * ADAPTATEUR DE DÉVELOPPEMENT (en mémoire).
 * Comptes et sessions disparaissent au redémarrage du processus.
 * Il n'est pas une source de vérité : le dépôt Prisma prendra le relais
 * après la tranche verticale (DEC-06 / ERD).
 */
import bcrypt from 'bcrypt'
import type {
  AuthRepository,
  AuthenticatedUser,
  NewUserInput
} from '../../modules/identity/identity.types'

export function createInMemoryAuthRepository(
  seed: readonly AuthenticatedUser[] = []
): AuthRepository {
  const users = new Map<string, AuthenticatedUser>(seed.map((user) => [user.id, user]))
  const sessions = new Map<string, import('../../modules/identity/identity.types').RefreshSessionRecord>()

  return {
    async findUserByEmail(email) {
      const normalized = email.trim().toLowerCase()
      return [...users.values()].find((user) => user.email?.toLowerCase() === normalized) ?? null
    },
    async findUserById(id) {
      return users.get(id) ?? null
    },
    async createUser(input: NewUserInput) {
      if ([...users.values()].some((user) => user.email?.toLowerCase() === input.email.toLowerCase())) {
        throw new Error('Un compte utilise déjà cet e-mail')
      }
      const user: AuthenticatedUser = {
        id: input.id,
        email: input.email,
        phone: null,
        passwordHash: input.passwordHash,
        isDisabled: false,
        memberships: [
          {
            tenantId: input.tenantId,
            establishmentId: input.establishmentId,
            roles: input.roles,
            tenantName: input.tenantName
          }
        ]
      }
      users.set(user.id, user)
      return user
    },
    async createSession(input) {
      sessions.set(input.id, {
        id: input.id,
        userId: input.userId,
        refreshTokenHash: input.refreshTokenHash,
        expiresAt: input.expiresAt,
        revokedAt: null
      })
    },
    async findSessionByRefreshHash(hash) {
      return [...sessions.values()].find((session) => session.refreshTokenHash === hash) ?? null
    },
    async revokeSession(sessionId, revokedAt) {
      const session = sessions.get(sessionId)
      if (session) {
        sessions.set(sessionId, { ...session, revokedAt })
      }
    },
    // Aucune invitation n'est créée par ce dépôt de développement.
    async findInvitation() {
      return null
    },
    async activateInvitation() {
      return null
    }
  }
}

/**
 * Compte de démonstration optionnel, entièrement piloté par l'environnement.
 * Aucun mot de passe n'est écrit dans le dépôt.
 */
export async function previewOwnerSeed(
  email: string | undefined,
  password: string | undefined
): Promise<AuthenticatedUser[]> {
  if (!email || !password) {
    return []
  }
  return [
    {
      id: '77777777-7777-4777-8777-777777777777',
      email,
      phone: null,
      passwordHash: await bcrypt.hash(password, 10),
      isDisabled: false,
      memberships: [
        {
          tenantId: '33333333-3333-4333-8333-333333333333',
          establishmentId: '44444444-4444-4444-8444-444444444444',
          roles: ['OWNER'],
          tenantName: "Le Jardin d'Or"
        }
      ]
    }
  ]
}
