import { z } from 'zod'
import { fail } from '../errors/app-error'
import type { TenantContext } from './context'
import { permissionsForRole, type Permission } from './permissions'

const accessClaimsSchema = z.object({
  sub: z.uuid(),
  tenantId: z.uuid(),
  establishmentId: z.uuid().nullable(),
  roles: z.array(z.string().min(1)).min(1),
  sessionId: z.uuid(),
  tokenUse: z.literal('access'),
  iat: z.number().int().nonnegative().optional(),
  exp: z.number().int().nonnegative()
})

const refreshClaimsSchema = z.object({
  sub: z.uuid(),
  sessionId: z.uuid(),
  tokenUse: z.literal('refresh'),
  iat: z.number().int().nonnegative().optional(),
  exp: z.number().int().nonnegative()
})

export type AccessTokenClaims = z.infer<typeof accessClaimsSchema>
export type RefreshTokenClaims = z.infer<typeof refreshClaimsSchema>

function assertNotExpired(exp: number, now: number): void {
  if (exp * 1000 <= now) {
    throw fail.unauthorized()
  }
}

export function parseAccessClaims(payload: unknown, now = Date.now()): AccessTokenClaims {
  const result = accessClaimsSchema.safeParse(payload)
  if (!result.success) {
    throw fail.unauthorized()
  }
  assertNotExpired(result.data.exp, now)
  return result.data
}

export function parseRefreshClaims(payload: unknown, now = Date.now()): RefreshTokenClaims {
  const result = refreshClaimsSchema.safeParse(payload)
  if (!result.success) {
    throw fail.unauthorized()
  }
  assertNotExpired(result.data.exp, now)
  return result.data
}

export function tenantContextFromClaims(payload: unknown, now = Date.now()): TenantContext {
  const claims = parseAccessClaims(payload, now)
  const permissions = new Set<Permission>()
  for (const role of claims.roles) {
    for (const permission of permissionsForRole(role)) {
      permissions.add(permission)
    }
  }
  if (permissions.size === 0) {
    throw fail.unauthorized()
  }
  return {
    tenantId: claims.tenantId,
    establishmentId: claims.establishmentId,
    userId: claims.sub,
    permissions
  }
}
