import Fastify from 'fastify'
import { env } from './config/env'
import { prisma } from './infrastructure/database/prisma'
import { AppError } from './shared/errors/app-error'

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.NODE_ENV === 'production' ? 'warn' : 'info' },
    trustProxy: true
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
