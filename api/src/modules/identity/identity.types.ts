export interface Credentials {
  email: string
  password: string
}

export interface RegisterInput {
  email: string
  password: string
  restaurantName: string
}

export interface RefreshRequest {
  refreshToken: string
}

export interface AcceptInvitationInput {
  token: string
  password: string
}

export interface UserMembership {
  tenantId: string
  establishmentId: string | null
  roles: readonly string[]
  tenantName?: string
  tenantSlug?: string
}

export interface AuthenticatedUser {
  id: string
  email: string | null
  phone: string | null
  passwordHash: string
  isDisabled: boolean
  memberships: readonly UserMembership[]
}

export interface IdentityUserView {
  userId: string
  email: string | null
  memberships: readonly UserMembership[]
}

export interface RefreshSessionRecord {
  id: string
  userId: string
  refreshTokenHash: string
  expiresAt: Date
  revokedAt: Date | null
}

export interface NewUserInput {
  id: string
  email: string
  passwordHash: string
  tenantId: string
  tenantName: string
  establishmentId: string | null
  roles: readonly string[]
}

export interface NewSessionInput {
  id: string
  userId: string
  refreshTokenHash: string
  expiresAt: Date
  userAgent?: string
  ipAddress?: string
}

export interface AccessTokenInput {
  sessionId: string
  userId: string
  tenantId: string
  establishmentId: string | null
  roles: readonly string[]
}

export interface RefreshTokenInput {
  sessionId: string
  userId: string
}

export interface VerifiedRefreshClaims {
  sub: string
  sessionId: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<AuthenticatedUser | null>
  findUserById(id: string): Promise<AuthenticatedUser | null>
  createUser(input: NewUserInput): Promise<AuthenticatedUser>
  createSession(input: NewSessionInput): Promise<void>
  findSessionByRefreshHash(hash: string): Promise<RefreshSessionRecord | null>
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>
  findInvitation(tokenHash: string, now: Date): Promise<{ userId: string } | null>
  /** Active l'invitation si elle est toujours valide et renvoie le compte chargé. */
  activateInvitation(
    userId: string,
    tokenHash: string,
    passwordHash: string,
    now: Date
  ): Promise<AuthenticatedUser | null>
}

export interface TokenIssuer {
  signAccess(input: AccessTokenInput): Promise<string>
  signRefresh(input: RefreshTokenInput): Promise<string>
  verifyRefresh(token: string): Promise<VerifiedRefreshClaims>
}

export interface IdentityDependencies {
  repository: AuthRepository
  tokens: TokenIssuer
  verifyPassword(password: string, hash: string): Promise<boolean>
  hashPassword(password: string): Promise<string>
  hashToken(token: string): Promise<string>
  now?: () => Date
  newId?: () => string
}
