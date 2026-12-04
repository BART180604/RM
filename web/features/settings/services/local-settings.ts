import { demoSettings } from "./demo-settings";
import {
  notificationChannels,
  notificationEvents,
} from "./settings-rules";
import type {
  Establishment,
  NotificationChannel,
  NotificationSettings,
  OpeningHours,
  PaymentMethodKey,
  PaymentSettings,
  PreferencesSettings,
  RestaurantSettings,
  SettingsState,
  UserProfile,
} from "../types/settings.types";

export const settingsStorageKey = "restaumanager.settings.v1";
export const settingsUpdatedEvent = "restaumanager:settings-updated";

const paymentMethods: PaymentMethodKey[] = ["especes", "mobile-money", "carte", "cheque"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function profileFrom(value: unknown, base: UserProfile): UserProfile {
  if (!isRecord(value)) {
    return base;
  }
  return {
    fullName: text(value.fullName, base.fullName),
    phone: text(value.phone, base.phone),
    email: text(value.email, base.email),
    role: text(value.role, base.role),
    updatedAt: text(value.updatedAt, base.updatedAt),
  };
}

function hoursFrom(value: unknown, base: OpeningHours[]): OpeningHours[] {
  if (!Array.isArray(value) || value.length !== 7) {
    return base;
  }
  const parsed = value.every(
    (item) =>
      isRecord(item) &&
      typeof item.day === "string" &&
      typeof item.closed === "boolean" &&
      typeof item.open === "string" &&
      typeof item.close === "string",
  );
  return parsed ? (value as OpeningHours[]) : base;
}

function restaurantFrom(value: unknown, base: RestaurantSettings): RestaurantSettings {
  if (!isRecord(value)) {
    return base;
  }
  return {
    displayName: text(value.displayName, base.displayName),
    legalName: text(value.legalName, base.legalName),
    phone: text(value.phone, base.phone),
    email: text(value.email, base.email),
    address: text(value.address, base.address),
    city: text(value.city, base.city),
    serviceNote: text(value.serviceNote, base.serviceNote),
    openingHours: hoursFrom(value.openingHours, base.openingHours),
    updatedAt: text(value.updatedAt, base.updatedAt),
  };
}

function preferencesFrom(value: unknown, base: PreferencesSettings): PreferencesSettings {
  if (!isRecord(value)) {
    return base;
  }
  const modules = Array.isArray(value.activeModules)
    ? value.activeModules.filter((item): item is PreferencesSettings["activeModules"][number] =>
        typeof item === "string",
      )
    : base.activeModules;
  return {
    mode: value.mode === "EQUIPE" ? "EQUIPE" : "INDEPENDANT",
    activeModules: modules,
    tableService: typeof value.tableService === "boolean" ? value.tableService : base.tableService,
    digitalMenu: typeof value.digitalMenu === "boolean" ? value.digitalMenu : base.digitalMenu,
    updatedAt: text(value.updatedAt, base.updatedAt),
  };
}

function paymentsFrom(value: unknown, base: PaymentSettings): PaymentSettings {
  if (!isRecord(value)) {
    return base;
  }
  const methods = paymentMethods.map((method) => {
    const fallback = base.methods.find((item) => item.method === method) ?? {
      method,
      enabled: false,
      providerLabel: "",
      requiresProviderConfirmation: method !== "especes" && method !== "cheque",
    };
    const stored = Array.isArray(value.methods)
      ? value.methods.find((item) => isRecord(item) && item.method === method)
      : undefined;
    if (!isRecord(stored)) {
      return fallback;
    }
    return {
      method,
      enabled: typeof stored.enabled === "boolean" ? stored.enabled : fallback.enabled,
      providerLabel: text(stored.providerLabel, fallback.providerLabel),
      requiresProviderConfirmation:
        typeof stored.requiresProviderConfirmation === "boolean"
          ? stored.requiresProviderConfirmation
          : fallback.requiresProviderConfirmation,
    };
  });
  return {
    methods,
    mobileMoneyProvider: text(value.mobileMoneyProvider, base.mobileMoneyProvider),
    cardTerminalLabel: text(value.cardTerminalLabel, base.cardTerminalLabel),
    updatedAt: text(value.updatedAt, base.updatedAt),
  };
}

function notificationsFrom(value: unknown, base: NotificationSettings): NotificationSettings {
  if (!isRecord(value)) {
    return base;
  }
  const channels = { ...base.channels };
  if (isRecord(value.channels)) {
    for (const channel of notificationChannels) {
      if (typeof value.channels[channel] === "boolean") {
        channels[channel] = value.channels[channel] as boolean;
      }
    }
  }
  const events = { ...base.events };
  if (isRecord(value.events)) {
    for (const event of notificationEvents) {
      const list = value.events[event];
      if (Array.isArray(list)) {
        events[event] = list.filter((channel): channel is NotificationChannel =>
          typeof channel === "string" &&
          notificationChannels.includes(channel as NotificationChannel),
        );
      }
    }
  }
  return {
    channels,
    events,
    quietHoursStart: text(value.quietHoursStart, base.quietHoursStart),
    quietHoursEnd: text(value.quietHoursEnd, base.quietHoursEnd),
    updatedAt: text(value.updatedAt, base.updatedAt),
  };
}

function isEstablishment(value: unknown): value is Establishment {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.city === "string" &&
    typeof value.phone === "string" &&
    typeof value.isPrimary === "boolean" &&
    typeof value.active === "boolean" &&
    typeof value.note === "string" &&
    typeof value.createdAt === "string" &&
    (typeof value.closedAt === "string" || value.closedAt === null) &&
    (value.origin === "demo" || value.origin === "local")
  );
}

function establishmentsFrom(value: unknown, base: Establishment[]): Establishment[] {
  if (!Array.isArray(value)) {
    return base;
  }
  const parsed = value.filter(isEstablishment);
  return parsed.length > 0 ? parsed : base;
}

export function parseSettings(raw: string | null): SettingsState {
  const base = demoSettings();
  if (!raw) {
    return base;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return base;
    }
    return {
      profile: profileFrom(parsed.profile, base.profile),
      restaurant: restaurantFrom(parsed.restaurant, base.restaurant),
      preferences: preferencesFrom(parsed.preferences, base.preferences),
      payments: paymentsFrom(parsed.payments, base.payments),
      notifications: notificationsFrom(parsed.notifications, base.notifications),
      establishments: establishmentsFrom(parsed.establishments, base.establishments),
    };
  } catch {
    return base;
  }
}

export function readSettings(): SettingsState {
  return parseSettings(window.localStorage.getItem(settingsStorageKey));
}

export function saveSettings(settings: SettingsState): SettingsState {
  window.localStorage.setItem(settingsStorageKey, JSON.stringify(settings));
  window.dispatchEvent(new Event(settingsUpdatedEvent));
  return settings;
}

export function saveSettingsSection<K extends keyof SettingsState>(
  section: K,
  value: SettingsState[K],
): SettingsState {
  return saveSettings({ ...readSettings(), [section]: value });
}
