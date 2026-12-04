import { randomUUID } from 'node:crypto'
import { fail } from '../../shared/errors/app-error'
import type {
  AccessTokenInput,
  AuthenticatedUser,
  Credentials,
  IdentityDependencies,
  RefreshRequest,
  RefreshSessionRecord,
  TokenPair,
  UserMembership
} from './identity.types'

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60

export function selectSingleMembership(user: AuthenticatedUser): UserMembership {
  if (user.isDisabled || user.memberships.length === 0) {
    throw fail.unauthorized()
  }
  if (user.memberships.length > 1) {
    throw fail.conflict('Plusieurs appartenances actives : sélection côté serveur requise')
  }
  return user.memberships[0]
}

export function assertSessionActive(session: RefreshSessionRecord, now: Date): void {
  if (session.revokedAt !== null || session.expiresAt.getTime() <= now.getTime()) {
    throw fail.unauthorized()
  }
}

async function issueTokens(
  deps: IdentityDependencies,
  user: AuthenticatedUser,
  membership: UserMembership,
  sessionId: string
): Promise<TokenPair> {
  const accessInput: AccessTokenInput = {
    sessionId,
    userId: user.id,
    tenantId: membership.tenantId,
    establishmentId: membership.establishmentId,
    roles: membership.roles
  }
  const accessToken = await deps.tokens.signAccess(accessInput)
  const refreshToken = await deps.tokens.signRefresh({ sessionId, userId: user.id })
  return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS }
}

export async function login(credentials: Credentials, deps: IdentityDependencies): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  const user = await deps.repository.findUserByEmail(credentials.email)
  if (!user || !(await deps.verifyPassword(credentials.password, user.passwordHash))) {
    throw fail.unauthorized()
  }
  const membership = selectSingleMembership(user)
  const sessionId = (deps.newId ?? (() => randomUUID()))()
  const refreshToken = await deps.tokens.signRefresh({ sessionId, userId: user.id })
  const refreshTokenHash = await deps.hashRefreshToken(refreshToken)
  await deps.repository.createSession({
    id: sessionId,
    userId: user.id,
    refreshTokenHash,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000)
  })
  return issueTokens(deps, user, membership, sessionId)
}

export async function refresh(request: RefreshRequest, deps: IdentityDependencies): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  const claims = await deps.tokens.verifyRefresh(request.refreshToken)
  const refreshTokenHash = await deps.hashRefreshToken(request.refreshToken)
  const session = await deps.repository.findSessionByRefreshHash(refreshTokenHash)
  if (!session || session.userId !== claims.sub || session.id !== claims.sessionId) {
    throw fail.unauthorized()
  }
  assertSessionActive(session, now)
  const user = await deps.repository.findUserById(session.userId)
  if (!user) {
    throw fail.unauthorized()
  }
  const membership = selectSingleMembership(user)
  await deps.repository.revokeSession(session.id, now)
  const nextSessionId = (deps.newId ?? (() => randomUUID()))()
  const nextRefreshToken = await deps.tokens.signRefresh({ sessionId: nextSessionId, userId: user.id })
  const nextRefreshTokenHash = await deps.hashRefreshToken(nextRefreshToken)
  await deps.repository.createSession({
    id: nextSessionId,
    userId: user.id,
    refreshTokenHash: nextRefreshTokenHash,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000)
  })
  const accessToken = await deps.tokens.signAccess({
    sessionId: nextSessionId,
    userId: user.id,
    tenantId: membership.tenantId,
    establishmentId: membership.establishmentId,
    roles: membership.roles
  })
  return { accessToken, refreshToken: nextRefreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS }
}

export async function logout(request: RefreshRequest, deps: IdentityDependencies): Promise<void> {
  const now = (deps.now ?? (() => new Date()))()
  const refreshTokenHash = await deps.hashRefreshToken(request.refreshToken)
  const session = await deps.repository.findSessionByRefreshHash(refreshTokenHash)
  if (session && session.revokedAt === null) {
    await deps.repository.revokeSession(session.id, now)
  }
}
