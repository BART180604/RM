import type {
  Establishment,
  NotificationSettings,
  OpeningHours,
  PaymentSettings,
  PreferencesSettings,
  RestaurantSettings,
  SettingsState,
  UserProfile,
} from "../types/settings.types";
import { notificationEvents, weekdayLabels } from "./settings-rules";

export function defaultOpeningHours(): OpeningHours[] {
  return weekdayLabels.map((day, index) => ({
    day,
    closed: index === 6,
    open: "11:00",
    close: index >= 4 ? "23:00" : "22:00",
  }));
}

export function demoProfile(now: Date = new Date()): UserProfile {
  return {
    fullName: "Aminatou Sègbédji",
    phone: "97123456",
    email: "aminatou@comptoirdimport.bj",
    role: "Propriétaire",
    updatedAt: now.toISOString(),
  };
}

export function demoRestaurant(now: Date = new Date()): RestaurantSettings {
  return {
    displayName: "Le Comptoir du Port",
    legalName: "Le Comptoir du Port SARL",
    phone: "97001122",
    email: "contact@comptoirdimport.bj",
    address: "Rue 12.045, quartier Sainte-Rita",
    city: "Cotonou",
    serviceNote: "Service en salle et à emporter. Dernière commande 30 minutes avant la fermeture.",
    openingHours: defaultOpeningHours(),
    updatedAt: now.toISOString(),
  };
}

export function demoPreferences(now: Date = new Date()): PreferencesSettings {
  return {
    mode: "INDEPENDANT",
    activeModules: ["commandes", "production", "stocks", "livraisons", "clients", "rapports"],
    tableService: false,
    digitalMenu: false,
    updatedAt: now.toISOString(),
  };
}

export function demoPayments(now: Date = new Date()): PaymentSettings {
  return {
    methods: [
      {
        method: "especes",
        enabled: true,
        providerLabel: "Caisse de l'établissement",
        requiresProviderConfirmation: false,
      },
      {
        method: "mobile-money",
        enabled: true,
        providerLabel: "MTN MoMo",
        requiresProviderConfirmation: true,
      },
      {
        method: "carte",
        enabled: false,
        providerLabel: "",
        requiresProviderConfirmation: true,
      },
      {
        method: "cheque",
        enabled: false,
        providerLabel: "",
        requiresProviderConfirmation: false,
      },
    ],
    mobileMoneyProvider: "MTN MoMo",
    cardTerminalLabel: "",
    updatedAt: now.toISOString(),
  };
}

export function demoNotifications(now: Date = new Date()): NotificationSettings {
  const events = Object.fromEntries(
    notificationEvents.map((event) => [event, ["push"] as NotificationSettings["events"][typeof event]]),
  ) as NotificationSettings["events"];
  return {
    channels: { push: true, email: false, sms: false, whatsapp: false },
    events,
    quietHoursStart: "22:30",
    quietHoursEnd: "07:00",
    updatedAt: now.toISOString(),
  };
}

export function demoEstablishments(now: Date = new Date()): Establishment[] {
  const createdAt = new Date(now.getTime() - 45 * 24 * 60 * 60_000).toISOString();
  return [
    {
      id: "ETB-DEMO-COTONOU",
      name: "Le Comptoir du Port — Cotonou",
      city: "Cotonou",
      phone: "97001122",
      isPrimary: true,
      active: true,
      note: "Établissement principal de démonstration.",
      createdAt,
      closedAt: null,
      origin: "demo",
    },
    {
      id: "ETB-DEMO-PORTO-NOVO",
      name: "Le Comptoir du Port — Porto-Novo",
      city: "Porto-Novo",
      phone: "96003344",
      isPrimary: false,
      active: true,
      note: "Second point de vente fictif, service du midi.",
      createdAt,
      closedAt: null,
      origin: "demo",
    },
  ];
}

export function demoSettings(now: Date = new Date()): SettingsState {
  return {
    profile: demoProfile(now),
    restaurant: demoRestaurant(now),
    preferences: demoPreferences(now),
    payments: demoPayments(now),
    notifications: demoNotifications(now),
    establishments: demoEstablishments(now),
  };
}
