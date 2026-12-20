export const PERMISSIONS = [
  'catalog:read',
  'catalog:manage',
  'customers:read',
  'customers:manage',
  'orders:read',
  'orders:create',
  'orders:modify',
  'orders:cancel',
  'production:read',
  'production:plan',
  'production:confirm',
  'waste:declare',
  'inventory:read',
  'inventory:adjust',
  'deliveries:read',
  'deliveries:assign',
  'deliveries:update',
  'payments:read',
  'payments:record',
  'payments:confirm',
  'payments:refund',
  'cash:read',
  'cash:open',
  'cash:close',
  'expenses:record',
  'reservations:read',
  'reservations:manage',
  'analytics:read',
  'site:manage',
  'site:publish',
  'audit:read',
  'users:invite',
  'roles:manage',
  'tenants:manage'
] as const

export type Permission = (typeof PERMISSIONS)[number]

const EVERYTHING: ReadonlyArray<Permission> = PERMISSIONS

export const ROLE_PERMISSIONS: Record<string, ReadonlyArray<Permission>> = {
  OWNER: EVERYTHING,
  MANAGER: EVERYTHING.filter((permission) => permission !== 'tenants:manage' && permission !== 'roles:manage'),
  WAITER: ['catalog:read', 'customers:read', 'customers:manage', 'orders:read', 'orders:create', 'orders:modify', 'reservations:read', 'reservations:manage'],
  COOK: ['catalog:read', 'orders:read', 'production:read', 'production:plan', 'waste:declare', 'inventory:read'],
  COURIER: ['orders:read', 'deliveries:read', 'deliveries:update'],
  CASHIER: ['catalog:read', 'orders:read', 'payments:read', 'payments:record', 'cash:read', 'cash:open', 'cash:close', 'expenses:record']
}

export function can(permissions: ReadonlySet<string>, permission: Permission): boolean {
  return permissions.has(permission)
}

export function permissionsForRole(role: string): ReadonlySet<Permission> {
  return new Set(ROLE_PERMISSIONS[role] ?? [])
}
