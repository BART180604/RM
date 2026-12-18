import assert from 'node:assert/strict'
import test from 'node:test'
import { fail } from '../src/shared/errors/app-error'
import { tenantContextFromClaims } from '../src/shared/authorization/tokens'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { credentialsSchema } from '../src/modules/identity/identity.schema'
import {
  acceptInvitation,
  assertSessionActive,
  login,
  logout,
  refresh,
  REFRESH_TOKEN_TTL_SECONDS,
  selectSingleMembership
} from '../src/modules/identity/identity.service'
import type {
  AuthenticatedUser,
  IdentityDependencies,
  NewSessionInput,
  RefreshSessionRecord
} from '../src/modules/identity/identity.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const SESSION_ONE = '44444444-4444-4444-8444-444444444444'
const SESSION_TWO = '55555555-5555-4555-8555-555555555555'
const NOW = new Date('2026-11-30T12:00:00.000Z')

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: USER_ID,
    email: 'owner@restaurant.test',
    phone: null,
    passwordHash: 'hash',
    isDisabled: false,
    memberships: [{ tenantId: TENANT_ID, establishmentId: ESTABLISHMENT_ID, roles: ['OWNER'] }],
    ...overrides
  }
}

function makeDeps(user = makeUser()) {
  const sessions = new Map<string, RefreshSessionRecord>()
  const ids = [SESSION_ONE, SESSION_TWO]
  const invitations = new Map([
    ['hash:jeton-valide', { userId: user.id, expiresAt: new Date(NOW.getTime() + 3_600_000) }]
  ])
  const deps: IdentityDependencies = {
    repository: {
      findUserByEmail: async (email) => (email === user.email ? user : null),
      findUserById: async (id) => (id === user.id ? user : null),
      createSession: async (input: NewSessionInput) => {
        sessions.set(input.id, {
          id: input.id,
          userId: input.userId,
          refreshTokenHash: input.refreshTokenHash,
          expiresAt: input.expiresAt,
          revokedAt: null
        })
      },
      findSessionByRefreshHash: async (hash) =>
        [...sessions.values()].find((session) => session.refreshTokenHash === hash) ?? null,
      revokeSession: async (sessionId, revokedAt) => {
        const session = sessions.get(sessionId)
        if (session) {
          session.revokedAt = revokedAt
        }
      },
      findInvitation: async (tokenHash, now) => {
        const invitation = invitations.get(tokenHash)
        return invitation && invitation.expiresAt > now
          ? { userId: invitation.userId }
          : null
      },
      activateInvitation: async (userId, tokenHash, passwordHash, now) => {
        const invitation = invitations.get(tokenHash)
        if (!invitation || invitation.expiresAt <= now || invitation.userId !== userId) {
          return null
        }
        invitations.delete(tokenHash)
        return { ...user, passwordHash }
      }
    },
    tokens: {
      signAccess: async (input) => `access:${input.tenantId}:${input.sessionId}`,
      signRefresh: async (input) => `refresh:${input.sessionId}:${input.userId}`,
      verifyRefresh: async (token) => {
        const [prefix, sessionId, userId] = token.split(':')
        if (prefix !== 'refresh' || !sessionId || !userId) {
          throw fail.unauthorized()
        }
        return { sub: userId, sessionId }
      }
    },
    verifyPassword: async (password, hash) => password === 'motdepasse-long' && hash === 'hash',
    hashPassword: async (password) => `bcrypt:${password}`,
    hashToken: async (token) => `hash:${token}`,
    now: () => NOW,
    newId: () => ids.shift() ?? SESSION_TWO
  }
  return { deps, sessions }
}

test('le contexte tenant vient du token et non du corps', () => {
  const context = tenantContextFromClaims(
    {
      sub: USER_ID,
      tenantId: TENANT_ID,
      establishmentId: ESTABLISHMENT_ID,
      roles: ['OWNER'],
      sessionId: SESSION_ONE,
      tokenUse: 'access',
      iat: Math.floor(NOW.getTime() / 1000),
      exp: Math.floor(NOW.getTime() / 1000) + 900
    },
    NOW.getTime()
  )
  assert.equal(context.tenantId, TENANT_ID)
  assert.equal(context.establishmentId, ESTABLISHMENT_ID)
  assert.equal(context.userId, USER_ID)
  assert.equal(context.permissions.has('orders:create'), true)
})

test('un token refresh ne construit pas de contexte tenant', () => {
  assert.throws(
    () =>
      tenantContextFromClaims(
        {
          sub: USER_ID,
          tenantId: TENANT_ID,
          establishmentId: ESTABLISHMENT_ID,
          roles: ['OWNER'],
          sessionId: SESSION_ONE,
          tokenUse: 'refresh',
          exp: Math.floor(NOW.getTime() / 1000) + 900
        },
        NOW.getTime()
      ),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
})

test('un token expiré est refusé', () => {
  assert.throws(
    () =>
      tenantContextFromClaims(
        {
          sub: USER_ID,
          tenantId: TENANT_ID,
          establishmentId: ESTABLISHMENT_ID,
          roles: ['OWNER'],
          sessionId: SESSION_ONE,
          tokenUse: 'access',
          exp: Math.floor(NOW.getTime() / 1000) - 1
        },
        NOW.getTime()
      ),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
})

test('le corps de connexion refuse tout tenantId', () => {
  assert.throws(
    () =>
      parseOrThrow(credentialsSchema, {
        email: 'owner@restaurant.test',
        password: 'motdepasse-long',
        tenantId: TENANT_ID
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('la sélection refuses plusieurs appartenances', () => {
  const user = makeUser({
    memberships: [
      { tenantId: TENANT_ID, establishmentId: ESTABLISHMENT_ID, roles: ['OWNER'] },
      { tenantId: TENANT_ID, establishmentId: null, roles: ['MANAGER'] }
    ]
  })
  assert.throws(
    () => selectSingleMembership(user),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('la connexion crée une session et retourne des jetons', async () => {
  const { deps, sessions } = makeDeps()
  const pair = await login({ email: 'owner@restaurant.test', password: 'motdepasse-long' }, deps)
  assert.equal(pair.accessToken, `access:${TENANT_ID}:${SESSION_ONE}`)
  assert.equal(pair.refreshToken, `refresh:${SESSION_ONE}:${USER_ID}`)
  const session = sessions.get(SESSION_ONE)
  assert.equal(session?.userId, USER_ID)
  assert.equal(session?.expiresAt.getTime(), NOW.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000)
})

test('le rafraîchissement révoque la session précédente', async () => {
  const { deps, sessions } = makeDeps()
  const first = await login({ email: 'owner@restaurant.test', password: 'motdepasse-long' }, deps)
  const second = await refresh({ refreshToken: first.refreshToken }, deps)
  assert.equal(sessions.get(SESSION_ONE)?.revokedAt?.getTime(), NOW.getTime())
  assert.equal(sessions.get(SESSION_TWO)?.revokedAt, null)
  assert.equal(second.refreshToken, `refresh:${SESSION_TWO}:${USER_ID}`)
})

test('la déconnexion est idempotente', async () => {
  const { deps, sessions } = makeDeps()
  const pair = await login({ email: 'owner@restaurant.test', password: 'motdepasse-long' }, deps)
  await logout({ refreshToken: pair.refreshToken }, deps)
  await logout({ refreshToken: pair.refreshToken }, deps)
  assert.equal(sessions.get(SESSION_ONE)?.revokedAt?.getTime(), NOW.getTime())
})

test('une session révoquée ou expirée est refusée', () => {
  const session: RefreshSessionRecord = {
    id: SESSION_ONE,
    userId: USER_ID,
    refreshTokenHash: 'hash',
    expiresAt: new Date(NOW.getTime() + 1000),
    revokedAt: null
  }
  assert.doesNotThrow(() => assertSessionActive(session, NOW))
  assert.throws(
    () => assertSessionActive({ ...session, revokedAt: NOW }, NOW),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
  assert.throws(
    () => assertSessionActive({ ...session, expiresAt: NOW }, NOW),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
})

test('une invitation valide active le compte puis ouvre une session unique', async () => {
  const { deps, sessions } = makeDeps()
  const tokens = await acceptInvitation(
    { token: 'jeton-valide', password: 'motdepasse-long' },
    deps
  )
  assert.equal(tokens.expiresIn > 0, true)
  assert.equal(tokens.accessToken.startsWith('access:'), true)
  assert.equal(sessions.size, 1)

  // Le jeton est à usage unique : la seconde tentative échoue.
  await assert.rejects(
    acceptInvitation({ token: 'jeton-valide', password: 'motdepasse-long' }, deps),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
})

test('une invitation inconnue ou un mot de passe trop court est refusé sans session', async () => {
  const { deps, sessions } = makeDeps()
  await assert.rejects(
    acceptInvitation({ token: 'inconnu', password: 'motdepasse-long' }, deps),
    (error: unknown) => (error as { code?: string }).code === 'UNAUTHORIZED'
  )
  await assert.rejects(
    acceptInvitation({ token: 'jeton-valide', password: 'court' }, deps),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.equal(sessions.size, 0)
})
