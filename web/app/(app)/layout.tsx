import type { ReactNode } from "react";
import Link from "next/link";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { tenantThemeStyle } from "@/features/tenants/services/tenant-theme";
import { AppShell } from "@/shared/components/app-shell";
import { PlusIcon } from "@/shared/components/icons";
import { ModeSurface } from "@/shared/components/mode-surface";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div style={tenantThemeStyle(demoTenantBrand)}>
      <AppShell
        brand={demoTenantBrand}
        primaryAction={
          <Link
            href="/commandes/nouvelle"
            aria-label="Nouvelle commande"
            className="inline-flex min-h-11 items-center gap-2 rounded-pill border-2 border-ink bg-terracotta px-4 text-sm font-semibold text-white shadow-[3px_3px_0_var(--sun-soft)] transition-all hover:-translate-y-0.5 hover:bg-terracotta-strong"
          >
            <PlusIcon className="h-5 w-5" />
            <span className="sr-only">Nouvelle commande</span>
          </Link>
        }
      >
        <ModeSurface>{children}</ModeSurface>
      </AppShell>
    </div>
  );
}
