import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  inviteUserSchema,
  membershipActionSchema,
  membershipRoleChangeSchema,
  userProfileUpdateSchema
} from './users.schema'
import type {
  InviteUserInput,
  MembershipActionInput,
  MembershipRoleChangeInput,
  UserProfileUpdateInput
} from './users.types'

export interface UserRoutesDependencies {
  inviteUser(input: InviteUserInput, context: TenantContext): Promise<{ id: string }>
  updateUserProfile(
    userId: string,
    input: UserProfileUpdateInput,
    context: TenantContext
  ): Promise<void>
  suspendMembership(
    membershipId: string,
    input: MembershipActionInput,
    context: TenantContext
  ): Promise<void>
  reactivateMembership(membershipId: string, context: TenantContext): Promise<void>
  revokeMembership(
    membershipId: string,
    input: MembershipActionInput,
    context: TenantContext
  ): Promise<void>
  changeMembershipRole(
    membershipId: string,
    input: MembershipRoleChangeInput,
    context: TenantContext
  ): Promise<void>
}

export async function userRoutes(
  app: FastifyInstance,
  deps: UserRoutesDependencies
): Promise<void> {
  app.post(
    '/users/invitations',
    { preHandler: [authenticate, requirePermissionFor('users:invite')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(inviteUserSchema, request.body)
      const result = await deps.inviteUser(body, context)
      return reply.code(201).send(result)
    }
  )

  app.patch(
    '/users/:id',
    { preHandler: [authenticate, requirePermissionFor('users:invite')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(userProfileUpdateSchema, request.body)
      await deps.updateUserProfile(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/memberships/:id/suspension',
    { preHandler: [authenticate, requirePermissionFor('roles:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(membershipActionSchema, request.body)
      await deps.suspendMembership(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/memberships/:id/reactivation',
    { preHandler: [authenticate, requirePermissionFor('roles:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      await deps.reactivateMembership(id, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/memberships/:id/revocation',
    { preHandler: [authenticate, requirePermissionFor('roles:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(membershipActionSchema, request.body)
      await deps.revokeMembership(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/memberships/:id/role',
    { preHandler: [authenticate, requirePermissionFor('roles:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(membershipRoleChangeSchema, request.body)
      await deps.changeMembershipRole(id, body, context)
      return reply.code(204).send()
    }
  )
}
