import { z } from 'zod'

export const credentialsSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(12).max(128)
  })
  .strict()

export const refreshRequestSchema = z
  .object({
    refreshToken: z.string().min(20).max(512)
  })
  .strict()

export const registerSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(12).max(128),
    restaurantName: z.string().trim().min(2).max(120)
  })
  .strict()

export const acceptInvitationSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: z.string().min(12).max(128)
  })
  .strict()
