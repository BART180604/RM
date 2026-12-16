import { PERMISSIONS, ROLE_PERMISSIONS } from '../../shared/authorization/permissions'
import type { DatabaseClient } from './prisma-client'

export const SYSTEM_ROLE_KEYS = ['OWNER', 'MANAGER', 'WAITER', 'COOK', 'COURIER', 'CASHIER'] as const
export type SystemRoleKey = (typeof SYSTEM_ROLE_KEYS)[number]

/** Idempotent : aligne le catalogue global de permissions. */
export async function seedPermissions(db: DatabaseClient): Promise<void> {
  for (const key of PERMISSIONS) {
    await db.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key }
    })
  }
}

/** Idempotent : crée/alimente les rôles système d'un tenant. */
export async function seedTenantSystemRoles(db: DatabaseClient, tenantId: string): Promise<void> {
  for (const roleKey of SYSTEM_ROLE_KEYS) {
    const role = await db.role.upsert({
      where: { tenantId_name: { tenantId, name: roleKey } },
      update: { isSystem: true, description: `Rôle système ${roleKey}` },
      create: { tenantId, name: roleKey, description: `Rôle système ${roleKey}`, isSystem: true }
    })

    const keys = ROLE_PERMISSIONS[roleKey] ?? []
    const permissions = await db.permission.findMany({ where: { key: { in: [...keys] } }, select: { id: true, key: true } })
    for (const permission of permissions) {
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id }
      })
    }
  }
}
