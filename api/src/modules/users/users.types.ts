export const ASSIGNABLE_ROLES = [
  'MANAGER',
  'WAITER',
  'COOK',
  'COURIER',
  'CASHIER'
] as const

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'SUSPENDED', 'REVOKED'] as const

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number]
export type MembershipRole = AssignableRole | 'OWNER'
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]

export interface InviteUserInput {
  name: string
  email?: string
  phone?: string
  role: AssignableRole
  establishmentId?: string
}

export interface UserContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface UserInvitationDraft {
  tenantId: string
  establishmentId: string | null
  name: string
  email: string | null
  phone: string | null
  role: AssignableRole
  status: 'ACTIVE'
  mustChangePassword: true
  invitedByUserId: string
  invitedAt: Date
  activationTokenHash: string
  activationExpiresAt: Date
}

export interface UserInvitationResult {
  id: string
  userId: string
  /** Vrai seulement si le compte vient d'être créé et attend son activation. */
  activationRequired: boolean
}

export interface UserIdentityRecord {
  email: string | null
  phone: string | null
}

export interface MembershipRecord {
  id: string
  tenantId: string
  userId: string
  establishmentId: string | null
  role: MembershipRole
  status: MembershipStatus
  revokedAt: Date | null
}

export interface MembershipActionInput {
  reason: string
}

export interface MembershipSuspension {
  membershipId: string
  status: 'SUSPENDED'
  reason: string
  suspendedAt: Date
  suspendedByUserId: string
}

export interface MembershipReactivation {
  membershipId: string
  status: 'ACTIVE'
  reactivatedAt: Date
  reactivatedByUserId: string
}

export interface MembershipRevocation {
  membershipId: string
  status: 'REVOKED'
  reason: string
  revokedAt: Date
  revokedByUserId: string
}

export interface MembershipRoleChangeInput {
  role: AssignableRole
  reason: string
}

export interface MembershipRoleChange {
  membershipId: string
  previousRole: MembershipRole
  role: AssignableRole
  reason: string
  changedAt: Date
  changedByUserId: string
}

export interface UserProfileUpdateInput {
  name?: string
  email?: string
  phone?: string
}

export interface UserProfileUpdate {
  name: string
  email: string | null
  phone: string | null
  updatedAt: Date
}

export interface UserPersistencePort {
  invite(draft: UserInvitationDraft): Promise<UserInvitationResult>
  updateProfile(tenantId: string, userId: string, update: UserProfileUpdate): Promise<void>
  suspendMembership(tenantId: string, membershipId: string, suspension: MembershipSuspension): Promise<void>
  reactivateMembership(tenantId: string, membershipId: string, reactivation: MembershipReactivation): Promise<void>
  revokeMembership(tenantId: string, membershipId: string, revocation: MembershipRevocation): Promise<void>
  changeMembershipRole(tenantId: string, membershipId: string, change: MembershipRoleChange): Promise<void>
}
