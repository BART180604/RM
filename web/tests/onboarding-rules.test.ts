import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { onboardingDefaults } from "../features/onboarding/services/onboarding-defaults";
import {
  hasErrors,
  isOnboardingReady,
  nextStepHref,
  onboardingSummary,
  paymentSummary,
  validateActivity,
  validatePayments,
  validateQuickItem,
  validateRestaurant,
  validateTeamInvite,
} from "../features/onboarding/services/onboarding-rules";
import type { OnboardingState } from "../features/onboarding/types/onboarding.types";

function state(overrides: Partial<OnboardingState> = {}): OnboardingState {
  return {
    ...onboardingDefaults(),
    restaurant: {
      name: "Maquis du Marché",
      activity: "restauration",
      phone: "+229 97 00 00 00",
      city: "Cotonou",
      address: "Quartier Ganhi",
      currency: "XOF",
      timeZone: "Africa/Porto-Novo",
    },
    paymentMethods: ["especes", "mobile-money"],
    mobileMoneyProvider: "MTN MoMo",
    ...overrides,
  };
}

describe("configuration initiale — activité", () => {
  it("accepte une activité avec au moins un canal", () => {
    assert.equal(hasErrors(validateActivity(state())), false);
  });

  it("refuse l'absence de canal", () => {
    assert.match(validateActivity(state({ channels: [] })).channels ?? "", /au moins un canal/);
  });

  it("refuse le service à table sans le canal sur place", () => {
    const errors = validateActivity(
      state({ channels: ["a-emporter", "livraison"], tableService: true }),
    );
    assert.match(errors.tableService ?? "", /service à table/);
  });
});

describe("configuration initiale — établissement", () => {
  it("accepte un établissement complet", () => {
    assert.equal(hasErrors(validateRestaurant(state())), false);
  });

  it("refuse un nom, un téléphone ou une ville manquants", () => {
    const empty = state({
      restaurant: {
        ...state().restaurant,
        name: "",
        phone: "",
        city: "",
      },
    });
    const errors = validateRestaurant(empty);
    assert.ok(errors.name);
    assert.ok(errors.phone);
    assert.ok(errors.city);
  });

  it("refuse un numéro trop court", () => {
    const errors = validateRestaurant(
      state({ restaurant: { ...state().restaurant, phone: "12" } }),
    );
    assert.match(errors.phone ?? "", /8 à 15/);
  });
});

describe("configuration initiale — premiers plats", () => {
  it("accepte un plat avec un prix entier en XOF", () => {
    assert.equal(
      hasErrors(
        validateQuickItem({ name: "Riz au poulet", categoryName: "Plats", priceCents: 1500 }),
      ),
      false,
    );
  });

  it("refuse un nom vide, un doublon ou une catégorie vide", () => {
    assert.ok(
      validateQuickItem({ name: "A", categoryName: "Plats", priceCents: 1500 }).name,
    );
    assert.ok(
      validateQuickItem(
        { name: "Riz au poulet", categoryName: "Plats", priceCents: 1500 },
        ["riz au poulet"],
      ).name,
    );
    assert.ok(
      validateQuickItem({ name: "Riz", categoryName: " ", priceCents: 1500 }).categoryName,
    );
  });

  it("refuse un prix nul, négatif ou décimal", () => {
    assert.ok(validateQuickItem({ name: "Riz", categoryName: "Plats", priceCents: 0 }).priceCents);
    assert.ok(validateQuickItem({ name: "Riz", categoryName: "Plats", priceCents: -100 }).priceCents);
    assert.ok(
      validateQuickItem({ name: "Riz", categoryName: "Plats", priceCents: 1500.5 }).priceCents,
    );
  });
});

describe("configuration initiale — paiements", () => {
  it("accepte plusieurs moyens et un service de mobile money renseigné", () => {
    assert.equal(hasErrors(validatePayments(["especes", "mobile-money"], "Moov Money")), false);
  });

  it("refuse l'absence de moyen de paiement", () => {
    assert.match(validatePayments([], "").paymentMethods ?? "", /au moins un moyen/);
  });

  it("exige le nom du service de mobile money", () => {
    assert.match(
      validatePayments(["mobile-money"], " ").mobileMoneyProvider ?? "",
      /mobile money/,
    );
  });

  it("résume les moyens choisis en français", () => {
    assert.equal(paymentSummary(["especes", "carte"]), "Espèces · Carte bancaire");
    assert.equal(paymentSummary([]), "Aucun moyen choisi");
  });
});

describe("configuration initiale — équipe et progression", () => {
  it("accepte une invitation vide, refuse une adresse illisible", () => {
    assert.equal(hasErrors(validateTeamInvite("")), false);
    assert.match(validateTeamInvite("pas-un-email").teamInviteEmail ?? "", /e-mail/);
    assert.equal(hasErrors(validateTeamInvite("equipe@exemple.fr")), false);
  });

  it("calcule le récapitulatif et la disponibilité à terminer", () => {
    const base = state({
      quickItems: [
        {
          id: "plat-1",
          categoryId: "cat-1",
          categoryName: "Plats",
          name: "Riz au poulet",
          priceCents: 1500,
          createdAt: "2026-12-05T09:00:00.000Z",
        },
      ],
      teamInviteEmail: "equipe@exemple.fr",
    });
    const summary = onboardingSummary(base);
    assert.equal(summary.channels, 2);
    assert.equal(summary.menuItems, 1);
    assert.equal(summary.paymentMethods, 2);
    assert.equal(summary.restaurantNamed, true);
    assert.equal(summary.teamPrepared, true);
    assert.equal(summary.completed, false);
    assert.equal(isOnboardingReady(base), true);
  });

  it("signale une configuration incomplète", () => {
    const incomplete = state({
      restaurant: { ...state().restaurant, name: "", city: "" },
      channels: [],
      paymentMethods: [],
    });
    assert.equal(isOnboardingReady(incomplete), false);
  });

  it("enchaîne les étapes dans l'ordre", () => {
    assert.equal(nextStepHref(3), "/onboarding/menu");
    assert.equal(nextStepHref(4), "/onboarding/paiements");
    assert.equal(nextStepHref(5), "/onboarding/equipe");
    assert.equal(nextStepHref(6), "/onboarding/recapitulatif");
  });
});
