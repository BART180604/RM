import type { TenantBrand, TenantBrandPreset } from "../types/tenant-brand.types";

export type TenantBrandTokens = {
  accent: string;
  accentStrong: string;
  accentSoft: string;
  secondary: string;
  secondarySoft: string;
  label: string;
};

export const tenantBrandPresets: Record<TenantBrandPreset, TenantBrandTokens> = {
  maison: {
    accent: "#8a6a2f",
    accentStrong: "#6f5322",
    accentSoft: "#eee9df",
    secondary: "#202020",
    secondarySoft: "#eee9df",
    label: "Maison",
  },
  marine: {
    accent: "#1f5f8b",
    accentStrong: "#174766",
    accentSoft: "#e1ebf1",
    secondary: "#23384a",
    secondarySoft: "#d9e4ea",
    label: "Marine",
  },
  prune: {
    accent: "#6b4a7a",
    accentStrong: "#51375d",
    accentSoft: "#eee7f0",
    secondary: "#3d2f47",
    secondarySoft: "#e6dfe9",
    label: "Prune",
  },
  olive: {
    accent: "#4f6b32",
    accentStrong: "#3b5226",
    accentSoft: "#e9eddf",
    secondary: "#2f3d22",
    secondarySoft: "#e2e7d7",
    label: "Olive",
  },
};

export const demoTenantBrand: TenantBrand = {
  tenantId: "33333333-3333-4333-8333-333333333333",
  displayName: "Le Jardin d'Or",
  monogram: "JD",
  logoUrl: null,
  preset: "maison",
};

export function tenantBrandFromPreset(brand: TenantBrand) {
  return tenantBrandPresets[brand.preset];
}

export function tenantBrandFromSession(session: {
  tenantId: string;
  tenantName: string | null;
}): TenantBrand {
  const displayName = session.tenantName ?? "Mon restaurant";
  const monogram =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
      .join("") || "RM";
  return {
    tenantId: session.tenantId,
    displayName,
    monogram,
    logoUrl: null,
    preset: "maison",
  };
}
