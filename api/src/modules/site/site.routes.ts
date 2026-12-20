import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { parseOrThrow } from '../../shared/validation/schemas'
import { saveSiteDraftSchema, siteSlugParamSchema } from './site.schema'
import type {
  PublicMenu,
  PublicSiteConfig,
  SiteConfigSnapshot,
  SiteContext,
  SiteDraftInput
} from './site.types'
import type { SiteTemplateDefinition } from './site.catalog'

export interface SiteRoutesDependencies {
  getConfig(context: SiteContext): Promise<SiteConfigSnapshot>
  saveDraft(input: SiteDraftInput, context: SiteContext): Promise<{ versionId: string }>
  publish(context: SiteContext): Promise<{ versionId: string }>
  getPublicConfig(slug: string): Promise<PublicSiteConfig | null>
  getPublicMenu(slug: string): Promise<PublicMenu | null>
  listTemplates(): readonly SiteTemplateDefinition[]
}

function requireSiteContext(context: TenantContext): SiteContext {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement actif requis pour le site')
  }
  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    userId: context.userId
  }
}

export async function siteRoutes(
  app: FastifyInstance,
  deps: SiteRoutesDependencies
): Promise<void> {
  app.get(
    '/site/config',
    { preHandler: [authenticate, requirePermissionFor('site:manage')] },
    async (request) => deps.getConfig(requireSiteContext(requireTenant(request)))
  )

  app.put(
    '/site/config/draft',
    { preHandler: [authenticate, requirePermissionFor('site:manage')] },
    async (request) => {
      const context = requireSiteContext(requireTenant(request))
      const body = parseOrThrow(saveSiteDraftSchema, request.body)
      return deps.saveDraft(body, context)
    }
  )

  app.post(
    '/site/config/publish',
    { preHandler: [authenticate, requirePermissionFor('site:publish')] },
    async (request) => deps.publish(requireSiteContext(requireTenant(request)))
  )

  // Catalogue public : uniquement des identifiants et libellés.
  app.get('/site/templates', async () => ({ templates: deps.listTemplates() }))

  app.get('/site/public/:slug', async (request, reply) => {
    const { slug } = parseOrThrow(siteSlugParamSchema, request.params)
    const site = await deps.getPublicConfig(slug)
    if (site === null) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Aucun site publié pour ce restaurant' }
      })
    }
    return reply.code(200).send(site)
  })

  app.get('/site/public/:slug/menu', async (request, reply) => {
    const { slug } = parseOrThrow(siteSlugParamSchema, request.params)
    const menu = await deps.getPublicMenu(slug)
    if (menu === null) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Aucun menu public pour ce restaurant' }
      })
    }
    return reply.code(200).send(menu)
  })
}
