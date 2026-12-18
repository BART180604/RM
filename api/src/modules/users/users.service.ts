import { fail } from '../../shared/errors/app-error'
import {
  normalizeEmail,
  normalizePhone,
  normalizeText
} from '../../shared/utils/contact'
import type {
  InviteUserInput,
  MembershipActionInput,
  MembershipReactivation,
  MembershipRecord,
  MembershipRevocation,
  MembershipRoleChange,
  MembershipRoleChangeInput,
  MembershipSuspension,
  UserContext,
  UserIdentityRecord,
  UserInvitationDraft,
  UserProfileUpdate,
  UserProfileUpdateInput
} from './users.types'
import { ASSIGNABLE_ROLES } from './users.types'

function assertReason(value: string, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function normalizeOptionalEmail(value: string | undefined): string | null {
  const raw = normalizeText(value)
  return raw === null ? null : normalizeEmail(raw)
}

function normalizeOptionalPhone(value: string | undefined): string | null {
  const raw = normalizeText(value)
  return raw === null ? null : normalizePhone(raw)
}

function assertAssignableRole(role: string): void {
  if (!ASSIGNABLE_ROLES.includes(role as (typeof ASSIGNABLE_ROLES)[number])) {
    throw fail.validation('Rôle non attribuable par invitation')
  }
}

function assertActiveOwnerCount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation('Nombre de propriétaires actifs invalide')
  }
}

export function countActiveOwners(memberships: readonly MembershipRecord[]): number {
  return memberships.filter(
    (membership) => membership.role === 'OWNER' && membership.status === 'ACTIVE'
  ).length
}

export function buildUserInvitation(
  input: InviteUserInput,
  context: UserContext,
  now = new Date()
): Omit<UserInvitationDraft, 'activationTokenHash' | 'activationExpiresAt'> {
  const name = normalizeText(input.name)
  if (name === null || name.length < 2) {
    throw fail.validation('Nom de l utilisateur requis (2 caractères minimum)')
  }
  assertAssignableRole(input.role)

  const email = normalizeOptionalEmail(input.email)
  const phone = normalizeOptionalPhone(input.phone)
  if (email === null && phone === null) {
    throw fail.validation('Un e-mail ou un téléphone est requis pour inviter un utilisateur')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: input.establishmentId ?? context.establishmentId,
    name,
    email,
    phone,
    role: input.role,
    status: 'ACTIVE',
    mustChangePassword: true,
    invitedByUserId: context.userId,
    invitedAt: now
  }
}

export function assertUniqueUserIdentity(
  candidate: UserIdentityRecord,
  existing: readonly UserIdentityRecord[]
): void {
  const email = normalizeOptionalEmail(candidate.email ?? undefined)
  const phone = normalizeOptionalPhone(candidate.phone ?? undefined)
  for (const other of existing) {
    const otherEmail = normalizeOptionalEmail(other.email ?? undefined)
    const otherPhone = normalizeOptionalPhone(other.phone ?? undefined)
    if (email !== null && otherEmail !== null && email === otherEmail) {
      throw fail.conflict('Un utilisateur porte déjà cet e-mail')
    }
    if (phone !== null && otherPhone !== null && phone === otherPhone) {
      throw fail.conflict('Un utilisateur porte déjà ce téléphone')
    }
  }
}

export function suspendMembership(
  membership: MembershipRecord,
  input: MembershipActionInput,
  actorId: string,
  activeOwnerCount: number,
  now = new Date()
): MembershipSuspension {
  assertActiveOwnerCount(activeOwnerCount)
  if (membership.status !== 'ACTIVE') {
    throw fail.transition('Seule une appartenance active peut être suspendue')
  }
  if (membership.role === 'OWNER' && activeOwnerCount <= 1) {
    throw fail.conflict('Le dernier propriétaire actif ne peut pas être suspendu')
  }
  return {
    membershipId: membership.id,
    status: 'SUSPENDED',
    reason: assertReason(input.reason, 'Suspension d appartenance'),
    suspendedAt: now,
    suspendedByUserId: actorId
  }
}

export function reactivateMembership(
  membership: MembershipRecord,
  actorId: string,
  now = new Date()
): MembershipReactivation {
  if (membership.status === 'REVOKED') {
    throw fail.transition('Une appartenance révoquée exige une nouvelle invitation')
  }
  if (membership.status !== 'SUSPENDED') {
    throw fail.conflict('L appartenance est déjà active')
  }
  return {
    membershipId: membership.id,
    status: 'ACTIVE',
    reactivatedAt: now,
    reactivatedByUserId: actorId
  }
}

export function revokeMembership(
  membership: MembershipRecord,
  input: MembershipActionInput,
  actorId: string,
  activeOwnerCount: number,
  now = new Date()
): MembershipRevocation {
  assertActiveOwnerCount(activeOwnerCount)
  if (membership.status === 'REVOKED') {
    throw fail.conflict('L appartenance est déjà révoquée')
  }
  if (membership.role === 'OWNER' && activeOwnerCount <= 1) {
    throw fail.conflict('Le dernier propriétaire actif ne peut pas être révoqué')
  }
  return {
    membershipId: membership.id,
    status: 'REVOKED',
    reason: assertReason(input.reason, 'Révocation d appartenance'),
    revokedAt: now,
    revokedByUserId: actorId
  }
}

export function changeMembershipRole(
  membership: MembershipRecord,
  input: MembershipRoleChangeInput,
  actorId: string,
  activeOwnerCount: number,
  now = new Date()
): MembershipRoleChange {
  assertActiveOwnerCount(activeOwnerCount)
  if (membership.status !== 'ACTIVE') {
    throw fail.transition('Seule une appartenance active peut changer de rôle')
  }
  if (membership.role === 'OWNER') {
    throw fail.conflict('Le rôle du propriétaire ne peut pas être modifié')
  }
  assertAssignableRole(input.role)
  if (membership.role === input.role) {
    throw fail.conflict('Le rôle demandé est déjà attribué')
  }
  return {
    membershipId: membership.id,
    previousRole: membership.role,
    role: input.role,
    reason: assertReason(input.reason, 'Changement de rôle'),
    changedAt: now,
    changedByUserId: actorId
  }
}

export function updateUserProfile(
  current: { name: string; email: string | null; phone: string | null },
  input: UserProfileUpdateInput,
  now = new Date()
): UserProfileUpdate {
  const name = input.name === undefined ? normalizeText(current.name) : normalizeText(input.name)
  if (name === null || name.length < 2) {
    throw fail.validation('Nom de l utilisateur requis (2 caractères minimum)')
  }
  const email = input.email === undefined ? current.email : normalizeOptionalEmail(input.email)
  const phone = input.phone === undefined ? current.phone : normalizeOptionalPhone(input.phone)
  if (email === null && phone === null) {
    throw fail.validation('Un e-mail ou un téléphone est requis')
  }
  return { name, email, phone, updatedAt: now }
}
