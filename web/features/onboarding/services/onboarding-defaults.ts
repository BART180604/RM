import type { OnboardingState } from "../types/onboarding.types";

const defaultTimestamp = "2026-12-05T08:00:00.000Z";

export function onboardingDefaults(): OnboardingState {
  return {
    mode: "INDEPENDANT",
    restaurant: {
      name: "",
      activity: "restauration",
      phone: "",
      city: "",
      address: "",
      currency: "XOF",
      timeZone: "Africa/Porto-Novo",
    },
    channels: ["sur-place", "a-emporter"],
    tableService: true,
    paymentMethods: ["especes"],
    mobileMoneyProvider: "",
    quickItems: [],
    teamInviteEmail: "",
    completedAt: null,
    updatedAt: defaultTimestamp,
  };
}
