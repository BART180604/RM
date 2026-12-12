"use server";

import { revalidatePath } from "next/cache";
import {
  applySiteConfigPatch,
  editableSectionFields,
  publishReadiness,
  reorderSections,
  setSectionContent,
  setSectionVisibility,
} from "@/features/site-config/services/site-config-editor";
import { getSiteConfigRepository } from "@/features/site-config/services/site-config-repository.factory";
import type { SiteBuilderState } from "@/features/site-config/types/site-builder.types";
import {
  siteSectionIds,
  siteTemplateIds,
  siteThemeIds,
  typographyIds,
  type SiteSectionId,
  type ThemeId,
} from "@/features/site-config/types/site-config.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { getTenantRepository } from "@/features/tenants/services/tenant-repository";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(formData: FormData, key: string): string | null {
  const value = text(formData, key);
  return value.length > 0 ? value : null;
}

function oneOf<T extends string>(values: readonly T[], raw: string, fallback: T): T {
  return (values as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

/**
 * En attendant la session de gestion, le tenant actif de l'aperçu vient de
 * la marque de démonstration côté serveur : jamais d'un champ du formulaire.
 */
export async function saveSiteConfigAction(
  _state: SiteBuilderState,
  formData: FormData,
): Promise<SiteBuilderState> {
  const tenantId = demoTenantBrand.tenantId;
  const repository = getSiteConfigRepository();
  const current = await repository.getDraft(tenantId);
  if (!current) {
    return { status: "error", message: "Aucun brouillon pour ce restaurant. Rechargez la page." };
  }

  try {
    const darkThemeRaw = text(formData, "darkThemeId");
    let config = applySiteConfigPatch(current.document, {
      identity: {
        name: text(formData, "name"),
        tagline: text(formData, "tagline"),
        description: text(formData, "description"),
        logoPath: optionalText(formData, "logoPath"),
        contact: {
          phone: optionalText(formData, "phone"),
          email: optionalText(formData, "email"),
          address: optionalText(formData, "address"),
          city: optionalText(formData, "city"),
        },
        socials: {
          instagram: text(formData, "instagram"),
          facebook: text(formData, "facebook"),
          whatsapp: text(formData, "whatsapp"),
          website: text(formData, "website"),
        },
      },
      hero: {
        eyebrow: text(formData, "heroEyebrow"),
        title: text(formData, "heroTitle"),
        accent: text(formData, "heroAccent"),
        description: text(formData, "heroDescription"),
        ctaLabel: text(formData, "heroCtaLabel"),
        ctaHref: text(formData, "heroCtaHref"),
        imagePath: optionalText(formData, "heroImagePath"),
      },
      theme: {
        themeId: oneOf(siteThemeIds, text(formData, "themeId"), current.document.theme.themeId),
        darkThemeId:
          darkThemeRaw === ""
            ? null
            : oneOf<ThemeId>(siteThemeIds, darkThemeRaw, siteThemeIds[1]),
        followSystem: formData.get("followSystem") === "on",
        typographyId: oneOf(
          typographyIds,
          text(formData, "typographyId"),
          current.document.theme.typographyId,
        ),
        accentOverride:
          formData.get("useCustomAccent") === "on"
            ? text(formData, "accentColor")
            : null,
      },
      templateId: oneOf(siteTemplateIds, text(formData, "templateId"), current.document.templateId),
      menu: {
        showPrices: formData.get("showPrices") === "on",
        showUnavailable: formData.get("showUnavailable") === "on",
      },
    });

    const order = text(formData, "sectionOrder")
      .split(",")
      .filter((id): id is SiteSectionId => (siteSectionIds as readonly string[]).includes(id));
    if (order.length === siteSectionIds.length) {
      config = reorderSections(config, order);
    }
    for (const id of siteSectionIds) {
      config = setSectionVisibility(config, id, formData.get(`section-${id}`) === "on");
      const fields = editableSectionFields[id];
      if (fields) {
        config = setSectionContent(
          config,
          id,
          Object.fromEntries(
            fields.map((field) => [field, text(formData, `section-${field}-${id}`)]),
          ),
        );
      }
    }

    if (text(formData, "intent") === "publish") {
      const readiness = publishReadiness(config);
      if (!readiness.ready) {
        return { status: "error", message: readiness.issues.join(" ") };
      }
      await repository.saveDraft(tenantId, config, "Propriétaire");
      await repository.publish(tenantId, "Propriétaire", "Publication depuis les paramètres");
      // Seul le site du restaurant concerné est invalidé.
      const tenant = await getTenantRepository().findById(tenantId);
      if (tenant) {
        revalidatePath(`/r/${tenant.slug}`);
        revalidatePath(`/r/${tenant.slug}/menu`);
      }
      revalidatePath("/parametres/site");
      return { status: "published", message: "Site publié avec la configuration enregistrée." };
    }

    await repository.saveDraft(tenantId, config, "Propriétaire");
    revalidatePath("/parametres/site");
    return {
      status: "saved",
      message: "Brouillon enregistré. Le public ne voit que la version publiée.",
    };
  } catch (caught) {
    return {
      status: "error",
      message: caught instanceof Error ? caught.message : "Enregistrement impossible.",
    };
  }
}

export async function restoreSiteConfigAction(versionId: string): Promise<void> {
  const tenantId = demoTenantBrand.tenantId;
  await getSiteConfigRepository().restore(tenantId, versionId, "Propriétaire");
  revalidatePath("/parametres/site");
}
