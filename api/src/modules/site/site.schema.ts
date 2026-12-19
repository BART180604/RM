import { z } from 'zod'

export const saveSiteDraftSchema = z
  .object({
    document: z.record(z.string(), z.unknown()),
    templateId: z.string().trim().min(1).max(64),
    themeId: z.string().trim().min(1).max(64),
    note: z.string().trim().max(500).optional()
  })
  .strict()

export const siteSlugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/, 'Slug invalide')
  })
  .strict()
