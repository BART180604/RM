import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  inviteUserSchema,
  membershipActionSchema,
  membershipRoleChangeSchema,
  userProfileUpdateSchema
} from '../src/modules/users/users.schema'
import {
  assertUniqueUserIdentity,
  buildUserInvitation,
  changeMembershipRole,
  countActiveOwners,
  reactivateMembership,
  revokeMembership,
  suspendMembership,
  updateUserProfile
} from '../src/modules/users/users.service'
import type {
  MembershipRecord,
  UserContext
} from '../src/modules/users/users.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const MEMBERSHIP_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: UserContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function invitationInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(inviteUserSchema, {
    name: '  Awa Houngbo ',
    email: 'Awa@Example.COM',
    phone: '+229 01 02 03 04',
    role: 'WAITER',
    ...overrides
  })
}

function membershipRecord(overrides: Partial<MembershipRecord> = {}): MembershipRecord {
  return {
    id: MEMBERSHIP_ID,
    tenantId: TENANT_ID,
    userId: '55555555-5555-4555-8555-555555555555',
    establishmentId: ESTABLISHMENT_ID,
    role: 'WAITER',
    status: 'ACTIVE',
    revokedAt: null,
    ...overrides
  }
}

test('une invitation normalise les coordonnées et force le changement de mot de passe', () => {
  const draft = buildUserInvitation(invitationInput(), CONTEXT, NOW)
  assert.equal(draft.name, 'Awa Houngbo')
  assert.equal(draft.email, 'awa@example.com')
  assert.equal(draft.phone, '22901020304')
  assert.equal(draft.role, 'WAITER')
  assert.equal(draft.status, 'ACTIVE')
  assert.equal(draft.mustChangePassword, true)
  assert.equal(draft.establishmentId, ESTABLISHMENT_ID)
  assert.equal(draft.invitedByUserId, USER_ID)
})

test('une invitation sans e-mail ni téléphone est refusée', () => {
  const input = parseOrThrow(inviteUserSchema, { name: 'Awa Houngbo', role: 'WAITER' })
  assert.throws(
    () => buildUserInvitation(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le rôle propriétaire ne peut pas être attribué par invitation', () => {
  assert.throws(
    () =>
      parseOrThrow(inviteUserSchema, {
        name: 'Awa Houngbo',
        email: 'awa@example.com',
        role: 'OWNER'
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un e-mail ou un téléphone déjà utilisé est refusé', () => {
  assert.throws(
    () =>
      assertUniqueUserIdentity(
        { email: 'AWA@example.com', phone: null },
        [{ email: 'awa@example.com', phone: null }]
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () =>
      assertUniqueUserIdentity(
        { email: null, phone: '22901020304' },
        [{ email: null, phone: '+229 01 02 03 04' }]
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() =>
    assertUniqueUserIdentity(
      { email: 'autre@example.com', phone: null },
      [{ email: 'awa@example.com', phone: null }]
    )
  )
})

test('seuls les propriétaires actifs sont comptés', () => {
  const count = countActiveOwners([
    membershipRecord({ role: 'OWNER', status: 'ACTIVE' }),
    membershipRecord({ role: 'OWNER', status: 'SUSPENDED' }),
    membershipRecord({ role: 'OWNER', status: 'REVOKED' }),
    membershipRecord({ role: 'MANAGER', status: 'ACTIVE' })
  ])
  assert.equal(count, 1)
})

test('suspendre une appartenance exige un motif et protège le dernier propriétaire', () => {
  const input = parseOrThrow(membershipActionSchema, { reason: 'Congé prolongé' })
  const result = suspendMembership(membershipRecord(), input, USER_ID, 2, NOW)
  assert.equal(result.status, 'SUSPENDED')
  assert.equal(result.reason, 'Congé prolongé')
  assert.equal(result.suspendedByUserId, USER_ID)

  assert.throws(
    () => suspendMembership(membershipRecord({ role: 'OWNER' }), input, USER_ID, 1, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () => suspendMembership(membershipRecord({ status: 'SUSPENDED' }), input, USER_ID, 2, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('une appartenance suspendue peut être réactivée, une révoquée non', () => {
  const reactivated = reactivateMembership(
    membershipRecord({ status: 'SUSPENDED' }),
    USER_ID,
    NOW
  )
  assert.equal(reactivated.status, 'ACTIVE')
  assert.equal(reactivated.reactivatedByUserId, USER_ID)

  assert.throws(
    () =>
      reactivateMembership(
        membershipRecord({ status: 'REVOKED', revokedAt: NOW }),
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
  assert.throws(
    () => reactivateMembership(membershipRecord(), USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('révoquer conserve la trace et protège le dernier propriétaire', () => {
  const input = parseOrThrow(membershipActionSchema, { reason: 'Départ de l entreprise' })
  const result = revokeMembership(membershipRecord(), input, USER_ID, 2, NOW)
  assert.equal(result.status, 'REVOKED')
  assert.equal(result.reason, 'Départ de l entreprise')
  assert.equal(result.revokedByUserId, USER_ID)
  assert.equal(result.revokedAt.getTime(), NOW.getTime())

  assert.throws(
    () => revokeMembership(membershipRecord({ role: 'OWNER' }), input, USER_ID, 1, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () =>
      revokeMembership(
        membershipRecord({ status: 'REVOKED', revokedAt: NOW }),
        input,
        USER_ID,
        2,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('changer de rôle trace l ancien et le nouveau rôle', () => {
  const input = parseOrThrow(membershipRoleChangeSchema, {
    role: 'CASHIER',
    reason: 'Affectation caisse'
  })
  const result = changeMembershipRole(membershipRecord(), input, USER_ID, 2, NOW)
  assert.equal(result.previousRole, 'WAITER')
  assert.equal(result.role, 'CASHIER')
  assert.equal(result.reason, 'Affectation caisse')
  assert.equal(result.changedByUserId, USER_ID)
})

test('le rôle propriétaire est figé et un rôle identique est refusé', () => {
  const input = parseOrThrow(membershipRoleChangeSchema, {
    role: 'MANAGER',
    reason: 'Réorganisation'
  })
  assert.throws(
    () => changeMembershipRole(membershipRecord({ role: 'OWNER' }), input, USER_ID, 2, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )

  const same = parseOrThrow(membershipRoleChangeSchema, {
    role: 'WAITER',
    reason: 'Réorganisation'
  })
  assert.throws(
    () => changeMembershipRole(membershipRecord(), same, USER_ID, 2, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une mise à jour de profil partielle garde l autre identifiant', () => {
  const input = parseOrThrow(userProfileUpdateSchema, { phone: '+229 05 06 07 08' })
  const update = updateUserProfile(
    { name: 'Awa Houngbo', email: 'awa@example.com', phone: null },
    input,
    NOW
  )
  assert.equal(update.name, 'Awa Houngbo')
  assert.equal(update.email, 'awa@example.com')
  assert.equal(update.phone, '22905060708')
  assert.equal(update.updatedAt.getTime(), NOW.getTime())
})

test('un profil ne peut pas perdre son dernier identifiant', () => {
  assert.throws(
    () =>
      updateUserProfile(
        { name: 'Awa Houngbo', email: 'awa@example.com', phone: null },
        { email: '   ' },
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
