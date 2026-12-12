import { z } from "zod";
import {
  siteSectionIds,
  siteTemplateIds,
  siteThemeIds,
  typographyIds,
  type SiteConfig,
} from "../types/site-config.types";

const identifierSchema = z.string().trim().min(1).max(64);
const pathSchema = z.string().trim().min(1).max(2048);
const shortTextSchema = z.string().trim().max(160);
const longTextSchema = z.string().trim().max(2000);

const contactSchema = z
  .object({
    phone: shortTextSchema.nullable(),
    email: z.string().trim().max(254).nullable(),
    address: longTextSchema.nullable(),
    city: shortTextSchema.nullable(),
  })
  .strict();

const identitySchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    tagline: shortTextSchema,
    description: longTextSchema,
    logoPath: pathSchema.nullable(),
    monogram: z.string().trim().min(1).max(4),
    contact: contactSchema,
    socials: z
      .object({
        whatsapp: shortTextSchema.optional(),
        instagram: shortTextSchema.optional(),
        facebook: shortTextSchema.optional(),
        tiktok: shortTextSchema.optional(),
        website: shortTextSchema.optional(),
      })
      .strict(),
  })
  .strict();

const heroSchema = z
  .object({
    eyebrow: shortTextSchema,
    title: z.string().trim().min(1).max(160),
    accent: shortTextSchema,
    description: longTextSchema,
    ctaLabel: shortTextSchema,
    ctaHref: z.string().trim().max(2048),
    imagePath: pathSchema.nullable(),
  })
  .strict();

const sectionSchema = z
  .object({
    id: z.enum(siteSectionIds),
    visible: z.boolean(),
    order: z.number().int().min(0).max(siteSectionIds.length - 1),
    content: z.record(z.string().max(80), z.string().max(2000)).optional(),
  })
  .strict();

const themeSchema = z
  .object({
    themeId: z.enum(siteThemeIds),
    darkThemeId: z.enum(siteThemeIds).nullable(),
    followSystem: z.boolean(),
    typographyId: z.enum(typographyIds),
    accentOverride: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Couleur attendue au format #RRGGBB")
      .nullable(),
  })
  .strict();

export const siteConfigSchema = z
  .object({
    tenantId: identifierSchema,
    establishmentId: identifierSchema.nullable(),
    identity: identitySchema,
    hero: heroSchema,
    templateId: z.enum(siteTemplateIds),
    theme: themeSchema,
    sections: z
      .array(sectionSchema)
      .min(1)
      .max(siteSectionIds.length)
      .refine(
        (sections) => new Set(sections.map((section) => section.id)).size === sections.length,
        "Chaque section ne peut apparaître qu'une fois",
      )
      .refine(
        (sections) => new Set(sections.map((section) => section.order)).size === sections.length,
        "Deux sections ne peuvent pas partager le même ordre",
      ),
    featuredItemIds: z.array(identifierSchema).max(12),
    menu: z
      .object({
        showPrices: z.boolean(),
        showUnavailable: z.boolean(),
      })
      .strict(),
  })
  .strict();

export function parseSiteConfig(input: unknown): SiteConfig {
  const result = siteConfigSchema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(
      `Configuration du site invalide : ${first ? `${first.path.join(".") || "document"} ${first.message}` : "données inattendues"}`,
    );
  }
  return result.data;
}
