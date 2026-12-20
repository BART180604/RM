import type { ReactNode } from "react";

/**
 * Layout du site client : indépendant du back-office.
 * Chaque page résout le restaurant depuis le slug, via l'API publique.
 */
export default function SiteTenantLayout({ children }: { children: ReactNode }) {
  return <div className="site-tenant">{children}</div>;
}
