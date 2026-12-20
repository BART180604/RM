import type { CSSProperties } from "react";
import { tenantBrandFromPreset } from "./tenant-brand";
import type { TenantBrand } from "../types/tenant-brand.types";

export function tenantThemeStyle(brand: TenantBrand): CSSProperties {
  const preset = tenantBrandFromPreset(brand);
  return {
    "--brand-accent": preset.accent,
    "--brand-accent-strong": preset.accentStrong,
    "--brand-accent-soft": preset.accentSoft,
    "--brand-secondary": preset.secondary,
    "--brand-secondary-soft": preset.secondarySoft,
  } as CSSProperties;
}
