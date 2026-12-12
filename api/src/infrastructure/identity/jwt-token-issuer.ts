import type { FastifyInstance } from 'fastify'
import { env } from '../../config/env'
import { fail } from '../../shared/errors/app-error'
import type {
  AccessTokenInput,
  RefreshTokenInput,
  TokenIssuer,
  VerifiedRefreshClaims
} from '../../modules/identity/identity.types'

const accessExpiry = '15m'
const refreshExpiry = '7d'

export function createJwtTokenIssuer(app: FastifyInstance): TokenIssuer {
  return {
    async signAccess(input: AccessTokenInput) {
      // `sub` est le vocabulaire attendu par la garde d'authentification partagée.
      const { userId, ...rest } = input
      return app.jwt.sign(
        { ...rest, sub: userId, tokenUse: 'access' },
        { expiresIn: accessExpiry }
      )
    },
    async signRefresh(input: RefreshTokenInput) {
      return app.jwt.sign(
        { sub: input.userId, sessionId: input.sessionId, tokenUse: 'refresh' },
        { expiresIn: refreshExpiry, key: env.JWT_REFRESH_SECRET }
      )
    },
    async verifyRefresh(token: string): Promise<VerifiedRefreshClaims> {
      try {
        const payload = app.jwt.verify<Record<string, unknown>>(token, {
          key: env.JWT_REFRESH_SECRET
        })
        if (
          payload.tokenUse !== 'refresh' ||
          typeof payload.sub !== 'string' ||
          typeof payload.sessionId !== 'string'
        ) {
          throw fail.unauthorized()
        }
        return { sub: payload.sub, sessionId: payload.sessionId }
      } catch {
        throw fail.unauthorized()
      }
    }
  }
}
