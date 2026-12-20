"use server";

import { revalidatePath } from "next/cache";
import { readWebSession } from "@/features/identity/services/session";
import {
  applySiteConfigPatch,
  editableSectionFields,
  publishReadiness,
  reorderSections,
  setSectionContent,
  setSectionVisibility,
} from "@/features/site-config/services/site-config-editor";
import {
  publishSite,
  readSiteConfig,
  saveSiteDraft,
} from "@/features/site-config/services/site-config-api";
import { createDefaultSiteConfig } from "@/features/site-config/services/site-config-defaults";
import { normalizeSiteConfig } from "@/features/site-config/services/site-config-normalize";
import type { SiteBuilderState } from "@/features/site-config/types/site-builder.types";
import {
  siteSectionIds,
  siteTemplateIds,
  siteThemeIds,
  typographyIds,
  type SiteSectionId,
  type ThemeId,
} from "@/features/site-config/types/site-config.types";
import { accessCookieName, readSessionCookie } from "@/shared/lib/session-cookies";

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

export async function saveSiteConfigAction(
  _state: SiteBuilderState,
  formData: FormData,
): Promise<SiteBuilderState> {
  const session = await readWebSession();
  if (!session) {
    return { status: "error", message: "Session expirée : reconnectez-vous." };
  }
  const accessToken = await readSessionCookie(accessCookieName);
  if (!accessToken) {
    return { status: "error", message: "Session expirée : reconnectez-vous." };
  }

  const fallback = {
    tenantId: session.tenantId,
    establishmentId: session.establishmentId,
    name: session.tenantName ?? "Mon restaurant",
    monogram: (session.tenantName ?? "RM").slice(0, 2).toUpperCase(),
  };

  try {
    const snapshot = await readSiteConfig(accessToken);
    const current = snapshot.draft
      ? normalizeSiteConfig(snapshot.draft.document, fallback)
      : createDefaultSiteConfig(fallback);

    const darkThemeRaw = text(formData, "darkThemeId");
    let config = applySiteConfigPatch(current, {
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
        themeId: oneOf(siteThemeIds, text(formData, "themeId"), current.theme.themeId),
        darkThemeId:
          darkThemeRaw === ""
            ? null
            : oneOf<ThemeId>(siteThemeIds, darkThemeRaw, siteThemeIds[1]),
        followSystem: formData.get("followSystem") === "on",
        typographyId: oneOf(
          typographyIds,
          text(formData, "typographyId"),
          current.theme.typographyId,
        ),
        accentOverride:
          formData.get("useCustomAccent") === "on"
            ? text(formData, "accentColor")
            : null,
      },
      templateId: oneOf(siteTemplateIds, text(formData, "templateId"), current.templateId),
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

    const publishing = text(formData, "intent") === "publish";
    if (publishing) {
      const readiness = publishReadiness(config);
      if (!readiness.ready) {
        return { status: "error", message: readiness.issues.join(" ") };
      }
    }

    await saveSiteDraft(accessToken, {
      document: config,
      templateId: config.templateId,
      themeId: config.theme.themeId,
      note: "Enregistrement depuis les paramètres",
    });

    if (publishing) {
      await publishSite(accessToken);
      if (session.tenantSlug) {
        revalidatePath(`/r/${session.tenantSlug}`);
        revalidatePath(`/r/${session.tenantSlug}/menu`);
      }
      revalidatePath("/parametres/site");
      return { status: "published", message: "Site publié avec la configuration enregistrée." };
    }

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
