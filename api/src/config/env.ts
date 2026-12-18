import 'dotenv/config'
import { z } from 'zod'

/** Une variable vide dans .env vaut « non renseignée », jamais une chaîne vide. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional()
  )

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    PORT: z.coerce.number().int().positive().default(4000),
    WEB_URL: z.string().url().default('http://localhost:3000'),
    // Compte de démonstration de l'aperçu : jamais une valeur par défaut en code.
    PREVIEW_OWNER_EMAIL: z.string().trim().email().optional(),
    PREVIEW_OWNER_PASSWORD: z.string().min(12).optional(),
    // Invitations : durée de vie du lien d'activation.
    INVITATION_TTL_HOURS: z.coerce.number().int().positive().max(720).default(72),
    // Envoi d'e-mail : "log" en développement, "http" en production.
    MAIL_DRIVER: z.enum(['log', 'http']).default('log'),
    MAIL_API_URL: optional(z.string().url()),
    MAIL_API_KEY: optional(z.string().min(1)),
    MAIL_FROM: optional(z.string().min(3))
  })
  .superRefine((value, ctx) => {
    if (value.MAIL_DRIVER !== 'http') return
    if (value.MAIL_API_URL === undefined) {
      ctx.addIssue({ code: 'custom', path: ['MAIL_API_URL'], message: 'MAIL_API_URL requis avec MAIL_DRIVER=http' })
    }
    if (value.MAIL_FROM === undefined) {
      ctx.addIssue({ code: 'custom', path: ['MAIL_FROM'], message: 'MAIL_FROM requis avec MAIL_DRIVER=http' })
    }
  })

export const env = envSchema.parse(process.env)
export type Env = z.infer<typeof envSchema>
