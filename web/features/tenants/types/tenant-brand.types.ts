export type TenantBrandPreset = "maison" | "marine" | "prune" | "olive";

export type TenantBrand = {
  tenantId: string;
  displayName: string;
  monogram: string;
  logoUrl: string | null;
  preset: TenantBrandPreset;
};
