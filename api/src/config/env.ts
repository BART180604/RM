import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_URL: z.string().url().default('http://localhost:3000'),
  // Compte de démonstration de l'aperçu : jamais une valeur par défaut en code.
  PREVIEW_OWNER_EMAIL: z.string().trim().email().optional(),
  PREVIEW_OWNER_PASSWORD: z.string().min(12).optional()
})

export const env = envSchema.parse(process.env)
export type Env = z.infer<typeof envSchema>
