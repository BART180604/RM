import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteBuilder } from "@/features/site-config/components/site-builder";
import { SitePreviewPanel } from "@/features/site-templates/components/site-preview-panel";
import { createDefaultSiteConfig } from "@/features/site-config/services/site-config-defaults";
import { publishReadiness } from "@/features/site-config/services/site-config-editor";
import { normalizeSiteConfig } from "@/features/site-config/services/site-config-normalize";
import { readSiteConfig } from "@/features/site-config/services/site-config-api";
import { readWebSession } from "@/features/identity/services/session";
import { EditorialHeader } from "@/shared/components/ui";
import { accessCookieName, readSessionCookie } from "@/shared/lib/session-cookies";
import { saveSiteConfigAction } from "./actions";

export const metadata: Metadata = {
  title: "Mon site internet",
  description: "Identité publique, hero, thème et sections du site client.",
};

export default async function SiteSettingsPage() {
  const session = await readWebSession();
  if (!session) {
    redirect("/connexion?suite=/parametres/site");
  }
  const accessToken = await readSessionCookie(accessCookieName);
  if (!accessToken) {
    redirect("/connexion?suite=/parametres/site");
  }

  const snapshot = await readSiteConfig(accessToken);
  const fallback = {
    tenantId: session.tenantId,
    establishmentId: session.establishmentId,
    name: session.tenantName ?? "Mon restaurant",
    monogram: (session.tenantName ?? "RM").slice(0, 2).toUpperCase(),
  };
  const config = snapshot.draft
    ? normalizeSiteConfig(snapshot.draft.document, fallback)
    : createDefaultSiteConfig(fallback);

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
        key={snapshot.draft?.id ?? "initial"}
        config={config}
        tenantSlug={session.tenantSlug}
        hasPublished={snapshot.published !== null}
        readiness={publishReadiness(config)}
        versions={[]}
        saveAction={saveSiteConfigAction}
      />

      <SitePreviewPanel config={config} slug={session.tenantSlug ?? "rive-dore"} />
    </div>
  );
}
