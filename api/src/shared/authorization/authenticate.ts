import '@fastify/jwt'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError, fail } from '../errors/app-error'
import { requirePermission } from './context'
import type { Permission } from './permissions'
import { tenantContextFromClaims } from './tokens'

export async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  try {
    const payload = await request.jwtVerify<Record<string, unknown>>()
    request.tenantContext = tenantContextFromClaims(payload)
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }
    throw fail.unauthorized()
  }
}

export function requirePermissionFor(permission: Permission) {
  return async (request: FastifyRequest): Promise<void> => {
    requirePermission(request, permission)
  }
}
