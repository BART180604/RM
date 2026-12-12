import type { FastifyInstance } from 'fastify'
import { parseOrThrow } from '../../shared/validation/schemas'
import { credentialsSchema, refreshRequestSchema, registerSchema } from './identity.schema'
import type { Credentials, RefreshRequest, RegisterInput, TokenPair } from './identity.types'

export interface IdentityServicePort {
  register(input: RegisterInput): Promise<TokenPair>
  login(credentials: Credentials): Promise<TokenPair>
  refresh(request: RefreshRequest): Promise<TokenPair>
  logout(request: RefreshRequest): Promise<void>
}

export async function identityRoutes(app: FastifyInstance, service: IdentityServicePort): Promise<void> {
  app.post('/auth/register', async (request, reply) => {
    const tokens = await service.register(parseOrThrow(registerSchema, request.body))
    return reply.code(201).send(tokens)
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
}
