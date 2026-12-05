export type PublicIconKey =
  | "orders"
  | "production"
  | "menu"
  | "delivery"
  | "finance"
  | "customers"
  | "team"
  | "report"
  | "stock"
  | "settings"
  | "calendar"
  | "key"
  | "table"
  | "receipt";

export type CapabilityState = "apercu" | "a-valider" | "differe";

export type PublicCapability = {
  id: string;
  title: string;
  summary: string;
  detail: string;
  state: CapabilityState;
  icon: PublicIconKey;
  href?: string;
};

export type PublicCapabilityGroup = {
  id: string;
  index: string;
  title: string;
  description: string;
  capabilities: PublicCapability[];
};

export type PublicPrinciple = {
  id: string;
  index: string;
  title: string;
  detail: string;
};

export type PublicStep = {
  id: string;
  index: string;
  title: string;
  detail: string;
};

export type PublicLimit = {
  id: string;
  title: string;
  detail: string;
};

export type PublicLink = {
  href: string;
  label: string;
};
