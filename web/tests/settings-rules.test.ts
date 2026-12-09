import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  activeModuleCount,
  deactivateEstablishment,
  emailError,
  formatOpeningHours,
  hasErrors,
  isQuietHour,
  normalizePhone,
  phoneError,
  settingsSections,
  toggleModule,
  upsertEstablishment,
  validateEstablishmentDraft,
  validateNotificationSettings,
  validateOpeningHours,
  validatePaymentSettings,
  validateProfileDraft,
} from "../features/settings/services/settings-rules";
import {
  demoNotifications,
  demoPayments,
  demoPreferences,
  demoProfile,
  demoRestaurant,
  demoSettings,
} from "../features/settings/services/demo-settings";
import type { Establishment, ModuleKey } from "../features/settings/types/settings.types";

function establishment(overrides: Partial<Establishment> = {}): Establishment {
  return {
    id: "ETB-1",
    name: "Le Comptoir",
    city: "Cotonou",
    phone: "97123456",
    isPrimary: true,
    active: true,
    note: "",
    createdAt: "2026-11-01T09:00:00.000Z",
    closedAt: null,
    origin: "local",
    ...overrides,
  };
}

describe("téléphone et profil", () => {
  it("normalise un numéro béninois avec préfixe 229", () => {
    assert.equal(normalizePhone("+229 97 12 34 56"), "97123456");
    assert.equal(normalizePhone("97-12-34-56"), "97123456");
  });

  it("refuse un numéro trop court", () => {
    assert.match(phoneError("1234") ?? "", /8 à 15/);
    assert.equal(phoneError("", false), null);
  });

  it("valide le profil complet et signale les champs manquants", () => {
    assert.equal(hasErrors(validateProfileDraft(demoProfile())), false);
    const errors = validateProfileDraft({
      fullName: "A",
      phone: "",
      email: "pas-un-email",
      role: "",
    });
    assert.ok(errors.fullName);
    assert.ok(errors.phone);
    assert.ok(errors.email);
    assert.ok(errors.role);
  });

  it("contrôle la lisibilité d'un e-mail", () => {
    assert.equal(emailError("", false), null);
    assert.equal(emailError("contact@exemple.bj"), null);
    assert.ok(emailError("contact@exemple"));
  });
});

describe("horaires d'ouverture", () => {
  it("accepte une semaine complète avec un jour fermé", () => {
    assert.equal(hasErrors(validateOpeningHours(demoRestaurant().openingHours)), false);
  });

  it("refuse une semaine incomplète ou une ouverture après la fermeture", () => {
    const hours = demoRestaurant().openingHours;
    assert.ok(validateOpeningHours(hours.slice(0, 6)).openingHours);
    const reversed = hours.map((day, index) =>
      index === 0 ? { ...day, open: "22:00", close: "11:00" } : day,
    );
    assert.ok(validateOpeningHours(reversed).openingHours);
  });

  it("résume les horaires sans masquer les jours fermés", () => {
    const summary = formatOpeningHours(demoRestaurant().openingHours);
    assert.match(summary, /jours? d'ouverture/);
    assert.match(formatOpeningHours([]), /non renseignés/);
  });
});

describe("préférences et modules", () => {
  it("compte les modules distincts", () => {
    const preferences = demoPreferences();
    assert.equal(activeModuleCount(preferences), preferences.activeModules.length);
  });

  it("désactive le service de salle quand les réservations sont retirées", () => {
    const preferences = {
      ...demoPreferences(),
      activeModules: ["commandes", "reservations"] as ModuleKey[],
      tableService: true,
    };
    const next = toggleModule(preferences, "reservations");
    assert.equal(next.activeModules.includes("reservations"), false);
    assert.equal(next.tableService, false);
  });

  it("réactive un module sans toucher aux autres", () => {
    const preferences = demoPreferences();
    const next = toggleModule(preferences, "reservations");
    assert.equal(next.activeModules.includes("reservations"), true);
    assert.equal(next.activeModules.length, preferences.activeModules.length + 1);
  });
});

describe("paiements et notifications", () => {
  it("exige au moins un moyen de paiement et un prestataire nommé", () => {
    const disabled = demoPayments();
    disabled.methods = disabled.methods.map((method) => ({ ...method, enabled: false }));
    assert.ok(validatePaymentSettings(disabled).methods);

    const missingProvider = demoPayments();
    missingProvider.mobileMoneyProvider = " ";
    assert.ok(validatePaymentSettings(missingProvider).mobileMoneyProvider);

    assert.equal(hasErrors(validatePaymentSettings(demoPayments())), false);
  });

  it("valide le silence et la matrice de notifications", () => {
    assert.equal(hasErrors(validateNotificationSettings(demoNotifications())), false);

    const same = demoNotifications();
    same.quietHoursStart = "22:00";
    same.quietHoursEnd = "22:00";
    assert.ok(validateNotificationSettings(same).quietHours);

    const empty = demoNotifications();
    empty.events = Object.fromEntries(
      Object.keys(empty.events).map((event) => [event, []]),
    ) as unknown as typeof empty.events;
    assert.ok(validateNotificationSettings(empty).events);
  });

  it("détecte une heure silencieuse, y compris après minuit", () => {
    const settings = demoNotifications();
    settings.quietHoursStart = "22:00";
    settings.quietHoursEnd = "07:00";
    assert.equal(
      isQuietHour(settings, new Date("2026-12-04T23:30:00.000+01:00")),
      true,
    );
    assert.equal(
      isQuietHour(settings, new Date("2026-12-04T12:00:00.000+01:00")),
      false,
    );
  });
});

describe("établissements", () => {
  it("refuse un doublon de nom", () => {
    const errors = validateEstablishmentDraft(
      { name: "le comptoir", city: "Cotonou", phone: "97123456", note: "" },
      [establishment()],
    );
    assert.ok(errors.name);
  });

  it("garde un seul établissement principal", () => {
    const list = [
      establishment({ id: "ETB-1", isPrimary: true }),
      establishment({ id: "ETB-2", name: "Annexe", isPrimary: false }),
    ];
    const next = upsertEstablishment(list, { ...list[1], isPrimary: true });
    assert.equal(next.filter((item) => item.isPrimary).length, 1);
    assert.equal(next.find((item) => item.isPrimary)?.id, "ETB-2");
  });

  it("refuse de fermer le dernier établissement actif", () => {
    assert.throws(
      () => deactivateEstablishment([establishment()], "ETB-1", new Date("2026-12-04T10:00:00Z")),
      /dernier établissement actif/,
    );
  });

  it("ferme sans supprimer et remplace le principal", () => {
    const list = [
      establishment({ id: "ETB-1", isPrimary: true }),
      establishment({ id: "ETB-2", name: "Annexe", isPrimary: false }),
    ];
    const next = deactivateEstablishment(list, "ETB-1", new Date("2026-12-04T10:00:00Z"));
    const closed = next.find((item) => item.id === "ETB-1");
    assert.equal(closed?.active, false);
    assert.equal(closed?.closedAt, "2026-12-04T10:00:00.000Z");
    assert.equal(next.find((item) => item.isPrimary)?.id, "ETB-2");
    assert.equal(next.length, list.length);
  });
});

describe("sections de paramètres", () => {
  it("expose onze sections avec des liens internes", () => {
    const sections = settingsSections(demoSettings());
    assert.equal(sections.length, 11);
    assert.equal(new Set(sections.map((section) => section.key)).size, 11);
    sections.forEach((section) => {
      assert.match(section.href, /^\/parametres\//);
      assert.ok(section.state.length > 0);
    });
  });
});
