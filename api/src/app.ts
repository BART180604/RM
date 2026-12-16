import { createHash } from 'node:crypto'
import fastifyCors from '@fastify/cors'
import fastifyJwt from '@fastify/jwt'
import bcrypt from 'bcrypt'
import Fastify from 'fastify'
import { env } from './config/env'
import { getPrismaClient } from './infrastructure/database/prisma-client'
import { prisma } from './infrastructure/database/prisma'
import {
  createInMemoryAuthRepository,
  previewOwnerSeed
} from './infrastructure/identity/in-memory-auth-repository'
import { createPrismaAuthRepository } from './infrastructure/identity/prisma-auth-repository'
import { createJwtTokenIssuer } from './infrastructure/identity/jwt-token-issuer'
import { identityRoutes } from './modules/identity/identity.routes'
import {
  currentUser,
  login as loginUser,
  logout as logoutUser,
  refresh as refreshSession,
  register as registerAccount
} from './modules/identity/identity.service'
import type { IdentityDependencies } from './modules/identity/identity.types'
import { AppError } from './shared/errors/app-error'

function shouldUsePrismaAuth(): boolean {
  if (process.env.AUTH_DRIVER === 'memory') return false
  if (process.env.AUTH_DRIVER === 'prisma') return true
  return env.NODE_ENV !== 'test'
}

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.NODE_ENV === 'production' ? 'warn' : 'info' },
    trustProxy: true
  })

  await app.register(fastifyJwt, { secret: env.JWT_SECRET })
  await app.register(fastifyCors, { origin: env.WEB_URL, credentials: true })

  const authRepository = shouldUsePrismaAuth()
    ? await (async () => {
        const db = getPrismaClient()
        const { ensurePreviewOwner } = await import('./infrastructure/identity/prisma-auth-repository')
        await ensurePreviewOwner(db, env.PREVIEW_OWNER_EMAIL, env.PREVIEW_OWNER_PASSWORD, (password) => bcrypt.hash(password, 10))
        return createPrismaAuthRepository(db)
      })()
    : createInMemoryAuthRepository(await previewOwnerSeed(env.PREVIEW_OWNER_EMAIL, env.PREVIEW_OWNER_PASSWORD))

  const identityDependencies: IdentityDependencies = {
    repository: authRepository,
    tokens: createJwtTokenIssuer(app),
    verifyPassword: (password, hash) => bcrypt.compare(password, hash),
    hashPassword: (password) => bcrypt.hash(password, 10),
    hashRefreshToken: async (token) => createHash('sha256').update(token).digest('hex')
  }
  await app.register(identityRoutes, {
    register: (input) => registerAccount(input, identityDependencies),
    me: (userId) => currentUser(userId, identityDependencies),
    login: (credentials) => loginUser(credentials, identityDependencies),
    refresh: (request) => refreshSession(request, identityDependencies),
    logout: (request) => logoutUser(request, identityDependencies)
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      void reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details }
      })
      return
    }
    request.log.error(error)
    void reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Erreur interne' } })
  })

  app.get('/health', async () => ({ status: 'ok', app: 'RestauManager API', version: '2.0.0' }))

  app.get('/health/ready', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return { status: 'ready' }
    } catch {
      return reply.status(503).send({ status: 'unavailable' })
    }
  })

  return app
}
