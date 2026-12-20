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
    // Envoi d'e-mail : "log" en développement, "http" ou "smtp" en production.
    MAIL_DRIVER: z.enum(['log', 'http', 'smtp']).default('log'),
    MAIL_API_URL: optional(z.string().url()),
    MAIL_API_KEY: optional(z.string().min(1)),
    MAIL_FROM: optional(z.string().min(3)),
    SMTP_HOST: optional(z.string().min(1)),
    SMTP_PORT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(65535).default(587)
    ),
    SMTP_SECURE: z.enum(['true', 'false']).default('false'),
    SMTP_USER: optional(z.string().min(1)),
    SMTP_PASSWORD: optional(z.string().min(1)),
    // Réservation publique : limite par tenant + IP, en mémoire de l'instance.
    PUBLIC_RESERVATION_RATE_LIMIT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(100).default(5)
    ),
    PUBLIC_RESERVATION_WINDOW_MINUTES: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(1440).default(10)
    ),
    // Commande publique : limite par tenant + IP et durée du suivi.
    PUBLIC_ORDER_RATE_LIMIT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(100).default(10)
    ),
    PUBLIC_ORDER_WINDOW_MINUTES: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(1440).default(10)
    ),
    PUBLIC_TRACKING_TTL_DAYS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().max(90).default(7)
    ),
    // Médias : stockage objet et taille maximale d'un fichier.
    MEDIA_DRIVER: z.enum(['disabled', 'cloudinary']).default('disabled'),
    MEDIA_MAX_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .max(50 * 1024 * 1024)
      .default(5 * 1024 * 1024),
    CLOUDINARY_CLOUD_NAME: optional(z.string().min(1)),
    CLOUDINARY_API_KEY: optional(z.string().min(1)),
    CLOUDINARY_API_SECRET: optional(z.string().min(1)),
    CLOUDINARY_FOLDER: z.string().trim().min(1).max(120).default('restaumanager')
  })
  .superRefine((value, ctx) => {
    if (value.MAIL_DRIVER === 'http') {
      if (value.MAIL_API_URL === undefined) {
        ctx.addIssue({ code: 'custom', path: ['MAIL_API_URL'], message: 'MAIL_API_URL requis avec MAIL_DRIVER=http' })
      }
      if (value.MAIL_FROM === undefined) {
        ctx.addIssue({ code: 'custom', path: ['MAIL_FROM'], message: 'MAIL_FROM requis avec MAIL_DRIVER=http' })
      }
    }
    if (value.MAIL_DRIVER === 'smtp') {
      if (value.SMTP_HOST === undefined) {
        ctx.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'SMTP_HOST requis avec MAIL_DRIVER=smtp' })
      }
      if (value.MAIL_FROM === undefined) {
        ctx.addIssue({ code: 'custom', path: ['MAIL_FROM'], message: 'MAIL_FROM requis avec MAIL_DRIVER=smtp' })
      }
      if ((value.SMTP_USER === undefined) !== (value.SMTP_PASSWORD === undefined)) {
        ctx.addIssue({ code: 'custom', path: ['SMTP_USER'], message: 'SMTP_USER et SMTP_PASSWORD vont ensemble' })
      }
    }
    if (value.MEDIA_DRIVER !== 'cloudinary') return
    for (const key of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as const) {
      if (value[key] === undefined) {
        ctx.addIssue({ code: 'custom', path: [key], message: `${key} requis avec MEDIA_DRIVER=cloudinary` })
      }
    }
  })

export const env = envSchema.parse(process.env)
export type Env = z.infer<typeof envSchema>
