import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

/**
 * Layout du site client : indépendant du back-office.
 * Il résout le restaurant depuis l'URL ; aucun identifiant tenant n'est
 * accepté depuis le navigateur.
 */
export default async function SiteTenantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tenant = await resolveTenantBySlug(slug);
  if (!tenant) {
    notFound();
  }
  return <div className="site-tenant">{children}</div>;
}
