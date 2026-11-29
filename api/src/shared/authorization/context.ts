import type { FastifyRequest } from 'fastify'
import { fail } from '../errors/app-error'
import type { Permission } from './permissions'
import { can } from './permissions'

export interface TenantContext {
  tenantId: string
  establishmentId: string | null
  userId: string
  permissions: ReadonlySet<Permission>
}

declare module 'fastify' {
  interface FastifyRequest {
    tenantContext?: TenantContext
  }
}

export function requireTenant(request: FastifyRequest): TenantContext {
  if (!request.tenantContext) {
    throw fail.tenantMissing()
  }
  return request.tenantContext
}

export function requirePermission(request: FastifyRequest, permission: Permission): TenantContext {
  const context = requireTenant(request)
  if (!can(context.permissions, permission)) {
    throw fail.forbidden(`Permission requise : ${permission}`)
  }
  return context
}

export function assertTenantOwns(context: TenantContext, resourceTenantId: string): void {
  if (context.tenantId !== resourceTenantId) {
    throw fail.tenantMismatch()
  }
}
