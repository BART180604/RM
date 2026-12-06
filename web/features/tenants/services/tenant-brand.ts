import type { TenantBrand, TenantBrandPreset } from "../types/tenant-brand.types";

export const tenantBrandPresets: Record<
  TenantBrandPreset,
  { accent: string; accentStrong: string; accentSoft: string; label: string }
> = {
  maison: { accent: "#9c472b", accentStrong: "#8b3d26", accentSoft: "#f1e4d8", label: "Maison" },
  marine: { accent: "#1f5f8b", accentStrong: "#174766", accentSoft: "#e1ebf1", label: "Marine" },
  prune: { accent: "#6b4a7a", accentStrong: "#51375d", accentSoft: "#eee7f0", label: "Prune" },
  olive: { accent: "#4f6b32", accentStrong: "#3b5226", accentSoft: "#e9eddf", label: "Olive" },
};

export const demoTenantBrand: TenantBrand = {
  tenantId: "demo",
  displayName: "Le Comptoir du Port",
  monogram: "CP",
  logoUrl: null,
  preset: "maison",
};

export function tenantBrandFromPreset(brand: TenantBrand) {
  return tenantBrandPresets[brand.preset];
}
