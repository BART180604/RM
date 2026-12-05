import type { PaymentMethodKey } from "@/features/settings/types/settings.types";

export type OnboardingMode = "INDEPENDANT" | "EQUIPE";

export type OnboardingChannel = "sur-place" | "a-emporter" | "livraison" | "precommande";

export type OnboardingStepId = "activite" | "menu" | "paiements" | "equipe" | "recapitulatif";

export type OnboardingRestaurant = {
  name: string;
  activity: string;
  phone: string;
  city: string;
  address: string;
  currency: "XOF";
  timeZone: string;
};

export type OnboardingQuickItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  priceCents: number;
  createdAt: string;
};

export type OnboardingState = {
  mode: OnboardingMode;
  restaurant: OnboardingRestaurant;
  channels: OnboardingChannel[];
  tableService: boolean;
  paymentMethods: PaymentMethodKey[];
  mobileMoneyProvider: string;
  quickItems: OnboardingQuickItem[];
  teamInviteEmail: string;
  completedAt: string | null;
  updatedAt: string;
};

export type OnboardingErrors = Partial<Record<string, string>>;

export type OnboardingStep = {
  id: OnboardingStepId;
  order: number;
  label: string;
  href: string;
  title: string;
};

export type OnboardingQuickItemDraft = {
  name: string;
  categoryName: string;
  priceCents: number;
};

export type OnboardingSummaryData = {
  channels: number;
  menuItems: number;
  paymentMethods: number;
  restaurantNamed: boolean;
  teamPrepared: boolean;
  completed: boolean;
};
