"use client";

import { useState } from "react";
import { MonitorIcon, SmartphoneIcon } from "@/shared/components/icons";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { SiteSurface } from "../../site-themes/components/site-surface";
import { resolveSiteTheme } from "../../site-themes/services/site-theme";
import { SiteRenderer } from "./site-renderer";

/**
 * Aperçu intégré du brouillon enregistré, dans le back-office.
 * Il rend le vrai template avec la vraie configuration, sans exposer
 * le brouillon sur une URL publique.
 */
export function SitePreviewPanel({ config, slug }: { config: SiteConfig; slug: string }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const siteTheme = resolveSiteTheme(config.theme.themeId, config.theme.typographyId, config.theme.accentOverride);

  return (
    <section className="ledger-panel" aria-labelledby="site-preview-title">
      <div className="ledger-panel__head">
        <div>
          <h2 id="site-preview-title" className="ledger-panel__title">
            Prévisualisation
          </h2>
          <p className="ledger-panel__desc">
            Dernier brouillon enregistré · {device === "desktop" ? "desktop" : "mobile"} ·{" "}
            {siteTheme.theme.label}
          </p>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Taille de l'aperçu">
          <button
            type="button"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
            className={`flex h-10 items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold transition-colors ${
              device === "desktop"
                ? "border-brand/40 bg-brand-tint text-brand"
                : "border-border bg-surface text-ink-soft hover:bg-sage-pale"
            }`}
          >
            <MonitorIcon className="h-4 w-4" />
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
            className={`flex h-10 items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold transition-colors ${
              device === "mobile"
                ? "border-brand/40 bg-brand-tint text-brand"
                : "border-border bg-surface text-ink-soft hover:bg-sage-pale"
            }`}
          >
            <SmartphoneIcon className="h-4 w-4" />
            Mobile
          </button>
        </div>
      </div>

      <div className="ledger-panel__body">
        <div className={`site-preview ${device === "mobile" ? "site-preview--mobile" : ""}`}>
          <div className="site-preview__viewport">
            <SiteSurface theme={siteTheme}>
              <SiteRenderer config={config} slug={slug} />
            </SiteSurface>
          </div>
        </div>
      </div>
    </section>
  );
}
