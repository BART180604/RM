import { randomUUID } from 'node:crypto'
import { fail } from '../../shared/errors/app-error'
import type {
  AcceptInvitationInput,
  AccessTokenInput,
  AuthenticatedUser,
  Credentials,
  IdentityDependencies,
  IdentityUserView,
  RefreshRequest,
  RefreshSessionRecord,
  RegisterInput,
  TokenPair,
  UserMembership
} from './identity.types'

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60
export const MINIMUM_PASSWORD_LENGTH = 12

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

/**
 * Une session n'émet qu'un seul jeton de rafraîchissement : celui qui est
 * enregistré est exactement celui qui est renvoyé au client.
 */
async function startSession(
  deps: IdentityDependencies,
  user: AuthenticatedUser,
  now: Date
): Promise<TokenPair> {
  const membership = selectSingleMembership(user)
  const sessionId = (deps.newId ?? (() => randomUUID()))()
  const refreshToken = await deps.tokens.signRefresh({ sessionId, userId: user.id })
  const refreshTokenHash = await deps.hashToken(refreshToken)
  await deps.repository.createSession({
    id: sessionId,
    userId: user.id,
    refreshTokenHash,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000)
  })
  const accessInput: AccessTokenInput = {
    sessionId,
    userId: user.id,
    tenantId: membership.tenantId,
    establishmentId: membership.establishmentId,
    roles: membership.roles
  }
  const accessToken = await deps.tokens.signAccess(accessInput)
  return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS }
}

export async function register(
  input: RegisterInput,
  deps: IdentityDependencies
): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  const email = input.email.trim().toLowerCase()
  const restaurantName = input.restaurantName.trim()
  if (restaurantName.length < 2) {
    throw fail.validation('Nom du restaurant requis (2 caractères minimum)')
  }
  if (input.password.length < MINIMUM_PASSWORD_LENGTH) {
    throw fail.validation(`Mot de passe : ${MINIMUM_PASSWORD_LENGTH} caractères minimum`)
  }
  if (await deps.repository.findUserByEmail(email)) {
    throw fail.conflict('Un compte utilise déjà cet e-mail')
  }
  const newId = deps.newId ?? (() => randomUUID())
  const user = await deps.repository.createUser({
    id: newId(),
    email,
    passwordHash: await deps.hashPassword(input.password),
    tenantId: newId(),
    tenantName: restaurantName,
    establishmentId: null,
    roles: ['OWNER']
  })
  return startSession(deps, user, now)
}

export async function login(credentials: Credentials, deps: IdentityDependencies): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  const user = await deps.repository.findUserByEmail(credentials.email)
  if (!user || !(await deps.verifyPassword(credentials.password, user.passwordHash))) {
    throw fail.unauthorized()
  }
  return startSession(deps, user, now)
}

export async function currentUser(
  userId: string,
  deps: IdentityDependencies
): Promise<IdentityUserView> {
  const user = await deps.repository.findUserById(userId)
  if (!user || user.isDisabled) {
    throw fail.unauthorized()
  }
  return { userId: user.id, email: user.email, memberships: user.memberships }
}

export async function refresh(request: RefreshRequest, deps: IdentityDependencies): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  const claims = await deps.tokens.verifyRefresh(request.refreshToken)
  const refreshTokenHash = await deps.hashToken(request.refreshToken)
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
  const nextRefreshTokenHash = await deps.hashToken(nextRefreshToken)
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
  const refreshTokenHash = await deps.hashToken(request.refreshToken)
  const session = await deps.repository.findSessionByRefreshHash(refreshTokenHash)
  if (session && session.revokedAt === null) {
    await deps.repository.revokeSession(session.id, now)
  }
}

/**
 * Activation d'une invitation : mot de passe choisi par l'invité, jeton à
 * usage unique. Le hash bcrypt n'est calculé qu'après validation du jeton.
 */
export async function acceptInvitation(
  input: AcceptInvitationInput,
  deps: IdentityDependencies
): Promise<TokenPair> {
  const now = (deps.now ?? (() => new Date()))()
  if (input.password.length < MINIMUM_PASSWORD_LENGTH) {
    throw fail.validation(`Mot de passe : ${MINIMUM_PASSWORD_LENGTH} caractères minimum`)
  }
  const tokenHash = await deps.hashToken(input.token)
  const invitation = await deps.repository.findInvitation(tokenHash, now)
  if (!invitation) {
    throw fail.unauthorized()
  }
  const passwordHash = await deps.hashPassword(input.password)
  const user = await deps.repository.activateInvitation(
    invitation.userId,
    tokenHash,
    passwordHash,
    now
  )
  if (!user) {
    throw fail.unauthorized()
  }
  return startSession(deps, user, now)
}
