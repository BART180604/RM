import { paymentMethodLabels, emailError, phoneError } from "@/features/settings/services/settings-rules";
import type { PaymentMethodKey } from "@/features/settings/types/settings.types";
import { assertXofAmount } from "@/shared/utils/formatPrice";
import type {
  OnboardingChannel,
  OnboardingErrors,
  OnboardingQuickItemDraft,
  OnboardingState,
  OnboardingStep,
  OnboardingSummaryData,
} from "../types/onboarding.types";

export const maxQuickItemPriceCents = 100_000_000;

export const paymentMethodKeys: PaymentMethodKey[] = ["especes", "mobile-money", "carte", "cheque"];

export const onboardingSteps: OnboardingStep[] = [
  {
    id: "activite",
    order: 3,
    label: "Activité",
    href: "/onboarding/activite",
    title: "Organisation de l'activité",
  },
  {
    id: "menu",
    order: 4,
    label: "Carte",
    href: "/onboarding/menu",
    title: "Premiers plats",
  },
  {
    id: "paiements",
    order: 5,
    label: "Paiements",
    href: "/onboarding/paiements",
    title: "Moyens de paiement",
  },
  {
    id: "equipe",
    order: 6,
    label: "Équipe",
    href: "/onboarding/equipe",
    title: "Équipe (facultatif)",
  },
  {
    id: "recapitulatif",
    order: 7,
    label: "Fin",
    href: "/onboarding/recapitulatif",
    title: "Fin de configuration",
  },
];

export const onboardingTotalSteps = 7;

export const channelLabels: Record<OnboardingChannel, string> = {
  "sur-place": "Sur place",
  "a-emporter": "À emporter",
  livraison: "Livraison",
  precommande: "Précommande",
};

export const channelDescriptions: Record<OnboardingChannel, string> = {
  "sur-place": "Les clients s'installent et sont servis à table.",
  "a-emporter": "Les clients récupèrent leur commande au comptoir.",
  livraison: "Les commandes partent vers une adresse ou un repère.",
  precommande: "Les commandes sont préparées pour un créneau à l'avance.",
};

export const activityLabels: Record<string, string> = {
  restauration: "Restauration sur place et à emporter",
  livraison: "Repas préparés et livraison",
  traiteur: "Traiteur et commandes spéciales",
};

export function stepByOrder(order: number): OnboardingStep | undefined {
  return onboardingSteps.find((step) => step.order === order);
}

export function nextStepHref(order: number): string {
  return stepByOrder(order + 1)?.href ?? "/onboarding/recapitulatif";
}

export function validateActivity(state: OnboardingState): OnboardingErrors {
  const errors: OnboardingErrors = {};
  if (state.channels.length === 0) {
    errors.channels = "Choisissez au moins un canal de service.";
  }
  if (state.tableService && !state.channels.includes("sur-place")) {
    errors.tableService =
      "Le service à table demande le canal « Sur place ». Désactivez-le ou ajoutez le sur place.";
  }
  return errors;
}

export function validateRestaurant(state: OnboardingState): OnboardingErrors {
  const errors: OnboardingErrors = {};
  const restaurant = state.restaurant;
  if (restaurant.name.trim().length < 2) {
    errors.name = "Indiquez le nom du restaurant.";
  }
  const phone = phoneError(restaurant.phone);
  if (phone) {
    errors.phone = phone;
  }
  if (restaurant.city.trim().length < 2) {
    errors.city = "Indiquez la ville.";
  }
  if (restaurant.address.trim().length > 160) {
    errors.address = "L'adresse ou le repère dépasse 160 caractères.";
  }
  return errors;
}

export function validateQuickItem(
  draft: OnboardingQuickItemDraft,
  existingNames: string[] = [],
): OnboardingErrors {
  const errors: OnboardingErrors = {};
  const name = draft.name.trim();
  const category = draft.categoryName.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom de plat d'au moins deux caractères.";
  } else if (
    existingNames.some(
      (existing) => existing.toLocaleLowerCase("fr-FR") === name.toLocaleLowerCase("fr-FR"),
    )
  ) {
    errors.name = "Un plat porte déjà ce nom dans cette catégorie.";
  }
  if (category.length < 2) {
    errors.categoryName = "Indiquez une catégorie d'au moins deux caractères.";
  }
  if (
    !Number.isSafeInteger(draft.priceCents) ||
    draft.priceCents <= 0 ||
    draft.priceCents > maxQuickItemPriceCents
  ) {
    errors.priceCents = "Le prix doit être un entier supérieur à zéro, en XOF sans décimale.";
  } else {
    try {
      assertXofAmount(draft.priceCents, "XOF");
    } catch {
      errors.priceCents = "Le prix doit être un entier en XOF, sans décimale.";
    }
  }

  return errors;
}

export function validatePayments(
  paymentMethods: PaymentMethodKey[],
  mobileMoneyProvider: string,
): OnboardingErrors {
  const errors: OnboardingErrors = {};
  if (paymentMethods.length === 0) {
    errors.paymentMethods = "Choisissez au moins un moyen de paiement.";
  }
  if (paymentMethods.includes("mobile-money") && mobileMoneyProvider.trim().length < 2) {
    errors.mobileMoneyProvider =
      "Indiquez le nom du service de mobile money utilisé (ex. : MTN MoMo, Moov Money).";
  }
  return errors;
}

export function validateTeamInvite(email: string): OnboardingErrors {
  const errors: OnboardingErrors = {};
  const message = emailError(email, false);
  if (message) {
    errors.teamInviteEmail = message;
  }
  return errors;
}

export function hasErrors(errors: OnboardingErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function onboardingSummary(state: OnboardingState): OnboardingSummaryData {
  return {
    channels: state.channels.length,
    menuItems: state.quickItems.length,
    paymentMethods: state.paymentMethods.length,
    restaurantNamed: state.restaurant.name.trim().length >= 2,
    teamPrepared: state.teamInviteEmail.trim().length > 0,
    completed: state.completedAt !== null,
  };
}

export function isOnboardingReady(state: OnboardingState): boolean {
  return (
    !hasErrors(validateRestaurant(state)) &&
    !hasErrors(validateActivity(state)) &&
    !hasErrors(validatePayments(state.paymentMethods, state.mobileMoneyProvider))
  );
}

export function paymentSummary(methods: PaymentMethodKey[]): string {
  if (methods.length === 0) {
    return "Aucun moyen choisi";
  }
  return methods.map((method) => paymentMethodLabels[method]).join(" · ");
}
