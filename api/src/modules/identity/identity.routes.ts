import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/authorization/authenticate'
import { requireTenant } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { parseOrThrow } from '../../shared/validation/schemas'
import {
  acceptInvitationSchema,
  credentialsSchema,
  refreshRequestSchema,
  registerSchema
} from './identity.schema'
import type {
  AcceptInvitationInput,
  Credentials,
  IdentityUserView,
  RefreshRequest,
  RegisterInput,
  TokenPair
} from './identity.types'

export interface IdentityServicePort {
  register(input: RegisterInput): Promise<TokenPair>
  me(userId: string): Promise<IdentityUserView>
  login(credentials: Credentials): Promise<TokenPair>
  refresh(request: RefreshRequest): Promise<TokenPair>
  logout(request: RefreshRequest): Promise<void>
  acceptInvitation(input: AcceptInvitationInput): Promise<TokenPair>
}

export async function identityRoutes(app: FastifyInstance, service: IdentityServicePort): Promise<void> {
  app.post('/auth/register', async (request, reply) => {
    const tokens = await service.register(parseOrThrow(registerSchema, request.body))
    return reply.code(201).send(tokens)
  })

  app.get('/auth/me', { preHandler: [authenticate] }, async (request) => {
    const context = requireTenant(request)
    const user = await service.me(context.userId)
    const membership =
      user.memberships.find((entry) => entry.tenantId === context.tenantId) ?? null
    if (!membership) {
      throw fail.tenantMismatch()
    }
    return { userId: user.userId, email: user.email, membership }
  })

  app.post('/auth/login', async (request) => {
    return service.login(parseOrThrow(credentialsSchema, request.body))
  })

  app.post('/auth/refresh', async (request) => {
    return service.refresh(parseOrThrow(refreshRequestSchema, request.body))
  })

  app.post('/auth/logout', async (request, reply) => {
    await service.logout(parseOrThrow(refreshRequestSchema, request.body))
    return reply.code(204).send()
  })

  app.post('/auth/invitations/accept', async (request) => {
    return service.acceptInvitation(parseOrThrow(acceptInvitationSchema, request.body))
  })
}
