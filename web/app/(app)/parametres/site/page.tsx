import type { Metadata } from "next";
import Link from "next/link";
import { SiteBuilder } from "@/features/site-config/components/site-builder";
import { SitePreviewPanel } from "@/features/site-templates/components/site-preview-panel";
import { createDefaultSiteConfig } from "@/features/site-config/services/site-config-defaults";
import { publishReadiness } from "@/features/site-config/services/site-config-editor";
import { getSiteConfigRepository } from "@/features/site-config/services/site-config-repository.factory";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { getTenantRepository } from "@/features/tenants/services/tenant-repository";
import { EditorialHeader } from "@/shared/components/ui";
import { restoreSiteConfigAction, saveSiteConfigAction } from "./actions";

export const metadata: Metadata = {
  title: "Mon site internet",
  description: "Identité publique, hero, thème et sections du site client.",
};

export default async function SiteSettingsPage() {
  // En attendant la session de gestion : tenant actif de l'aperçu.
  const tenantId = demoTenantBrand.tenantId;
  const tenant = await getTenantRepository().findById(tenantId);
  const repository = getSiteConfigRepository();
  const draft = await repository.getDraft(tenantId);
  const published = await repository.getPublished(tenantId);
  const versions = await repository.listVersions(tenantId);

  const config =
    draft?.document ??
    createDefaultSiteConfig({
      tenantId,
      establishmentId: tenant?.mainEstablishmentId ?? null,
      name: tenant?.name ?? demoTenantBrand.displayName,
      monogram: demoTenantBrand.monogram,
    });

  return (
    <div className="space-y-8">
      <EditorialHeader
        kicker="Paramètres · site client"
        title="Le site public du restaurant."
        description="Identité, hero, template, thème et sections. Le brouillon se publie explicitement : le public ne voit que la version publiée."
        action={
          <Link href="/parametres" className="editorial-header__back">
            Tous les paramètres
          </Link>
        }
      />

      <SiteBuilder
        key={draft?.id ?? "initial"}
        config={config}
        tenantSlug={tenant?.slug ?? "rive-dore"}
        hasPublished={published !== null}
        readiness={publishReadiness(config)}
        versions={versions.slice(0, 8).map((version) => ({
          id: version.id,
          status: version.status,
          note: version.note,
          createdAt: version.createdAt,
          restore: restoreSiteConfigAction.bind(null, version.id),
        }))}
        saveAction={saveSiteConfigAction}
      />

      <SitePreviewPanel config={config} slug={tenant?.slug ?? "rive-dore"} />
    </div>
  );
}
