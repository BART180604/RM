export interface Credentials {
  email: string
  password: string
}

export interface RefreshRequest {
  refreshToken: string
}

export interface UserMembership {
  tenantId: string
  establishmentId: string | null
  roles: readonly string[]
}

export interface AuthenticatedUser {
  id: string
  email: string | null
  phone: string | null
  passwordHash: string
  isDisabled: boolean
  memberships: readonly UserMembership[]
}

export interface RefreshSessionRecord {
  id: string
  userId: string
  refreshTokenHash: string
  expiresAt: Date
  revokedAt: Date | null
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
  createSession(input: NewSessionInput): Promise<void>
  findSessionByRefreshHash(hash: string): Promise<RefreshSessionRecord | null>
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>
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
  hashRefreshToken(token: string): Promise<string>
  now?: () => Date
  newId?: () => string
}
