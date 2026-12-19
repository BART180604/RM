import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import type { MediaUploadInput } from './media.types'

export interface MediaRoutesDependencies {
  uploadMedia(
    input: MediaUploadInput,
    context: TenantContext
  ): Promise<{ id: string; url: string; mimeType: string; sizeBytes: number }>
}

/**
 * Envoi binaire brut (image), sans multipart ni dépendance.
 * Le type MIME vient de l'en-tête Content-Type, la taille du corps.
 */
export async function mediaRoutes(
  app: FastifyInstance,
  deps: MediaRoutesDependencies
): Promise<void> {
  app.post(
    '/media',
    { preHandler: [authenticate, requirePermissionFor('site:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      if (!Buffer.isBuffer(request.body)) {
        throw fail.validation('Corps binaire requis')
      }
      const rawType = request.headers['content-type'] ?? ''
      const purposeHeader = request.headers['x-media-purpose']
      const result = await deps.uploadMedia(
        {
          content: request.body,
          mimeType: rawType,
          purpose: typeof purposeHeader === 'string' ? purposeHeader.slice(0, 80) : null
        },
        context
      )
      return reply.code(201).send(result)
    }
  )
}
