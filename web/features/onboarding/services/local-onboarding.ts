import { readSettings, saveSettingsSection } from "@/features/settings/services/local-settings";
import type { PaymentMethodKey } from "@/features/settings/types/settings.types";
import {
  channelLabels,
  paymentMethodKeys,
  validatePayments,
} from "./onboarding-rules";
import { onboardingDefaults } from "./onboarding-defaults";
import type {
  OnboardingChannel,
  OnboardingRestaurant,
  OnboardingState,
} from "../types/onboarding.types";

export const onboardingStorageKey = "restaumanager.onboarding.v1";
export const onboardingUpdatedEvent = "restaumanager:onboarding-updated";

const channels = Object.keys(channelLabels) as OnboardingChannel[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function restaurantFrom(value: unknown, fallback: OnboardingRestaurant): OnboardingRestaurant {
  if (!isRecord(value)) {
    return fallback;
  }
  return {
    name: text(value.name, fallback.name),
    activity: text(value.activity, fallback.activity),
    phone: text(value.phone, fallback.phone),
    city: text(value.city, fallback.city),
    address: text(value.address, fallback.address),
    currency: "XOF",
    timeZone: text(value.timeZone, fallback.timeZone),
  };
}

function channelsFrom(value: unknown, fallback: OnboardingChannel[]): OnboardingChannel[] {
  if (!Array.isArray(value)) {
    return fallback;
  }
  const parsed = value.filter((entry): entry is OnboardingChannel =>
    typeof entry === "string" && channels.includes(entry as OnboardingChannel),
  );
  return parsed.length > 0 ? parsed : fallback;
}

function paymentsFrom(value: unknown, fallback: PaymentMethodKey[]): PaymentMethodKey[] {
  if (!Array.isArray(value)) {
    return fallback;
  }
  return value.filter((entry): entry is PaymentMethodKey =>
    typeof entry === "string" && paymentMethodKeys.includes(entry as PaymentMethodKey),
  );
}

function quickItemsFrom(
  value: unknown,
  fallback: OnboardingState["quickItems"],
): OnboardingState["quickItems"] {
  if (!Array.isArray(value)) {
    return fallback;
  }
  return value.filter(
    (entry): entry is OnboardingState["quickItems"][number] =>
      isRecord(entry) &&
      typeof entry.id === "string" &&
      typeof entry.categoryId === "string" &&
      typeof entry.categoryName === "string" &&
      typeof entry.name === "string" &&
      Number.isSafeInteger(entry.priceCents) &&
      typeof entry.createdAt === "string",
  );
}

export function parseOnboarding(raw: string | null): OnboardingState {
  const base = onboardingDefaults();
  if (!raw) {
    return base;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return base;
    }
    return {
      mode: parsed.mode === "EQUIPE" ? "EQUIPE" : "INDEPENDANT",
      restaurant: restaurantFrom(parsed.restaurant, base.restaurant),
      channels: channelsFrom(parsed.channels, base.channels),
      tableService:
        typeof parsed.tableService === "boolean" ? parsed.tableService : base.tableService,
      paymentMethods: paymentsFrom(parsed.paymentMethods, base.paymentMethods),
      mobileMoneyProvider: text(parsed.mobileMoneyProvider, base.mobileMoneyProvider),
      quickItems: quickItemsFrom(parsed.quickItems, base.quickItems),
      teamInviteEmail: text(parsed.teamInviteEmail, base.teamInviteEmail),
      completedAt: typeof parsed.completedAt === "string" ? parsed.completedAt : null,
      updatedAt: text(parsed.updatedAt, base.updatedAt),
    };
  } catch {
    return base;
  }
}

export function readOnboarding(): OnboardingState {
  if (typeof window === "undefined") {
    return onboardingDefaults();
  }
  return parseOnboarding(window.localStorage.getItem(onboardingStorageKey));
}

export function saveOnboarding(patch: Partial<OnboardingState>): OnboardingState {
  const current = readOnboarding();
  const next: OnboardingState = {
    ...current,
    ...patch,
    restaurant: { ...current.restaurant, ...patch.restaurant },
    updatedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(onboardingStorageKey, JSON.stringify(next));
  window.dispatchEvent(new Event(onboardingUpdatedEvent));
  return next;
}

export function applyOnboardingPayments(state: OnboardingState): void {
  if (typeof window === "undefined") {
    return;
  }
  const settings = readSettings();
  const methods = paymentMethodKeys.map((method) => {
    const existing = settings.payments.methods.find((entry) => entry.method === method);
    return {
      method,
      enabled: state.paymentMethods.includes(method),
      providerLabel:
        method === "mobile-money"
          ? state.mobileMoneyProvider.trim()
          : (existing?.providerLabel ?? ""),
      requiresProviderConfirmation: method !== "especes" && method !== "cheque",
    };
  });
  saveSettingsSection("payments", {
    ...settings.payments,
    methods,
    mobileMoneyProvider: state.mobileMoneyProvider.trim(),
    updatedAt: new Date().toISOString(),
  });
}

export function applyOnboardingRestaurant(state: OnboardingState): void {
  if (typeof window === "undefined") {
    return;
  }
  const settings = readSettings();
  const restaurant = state.restaurant.name.trim();
  const now = new Date().toISOString();

  if (restaurant) {
    saveSettingsSection("restaurant", {
      ...settings.restaurant,
      displayName: state.restaurant.name.trim(),
      phone: state.restaurant.phone.trim() || settings.restaurant.phone,
      city: state.restaurant.city.trim() || settings.restaurant.city,
      address: state.restaurant.address.trim() || settings.restaurant.address,
      updatedAt: now,
    });
  }

  saveSettingsSection("preferences", {
    ...settings.preferences,
    mode: state.mode,
    tableService: state.tableService,
    updatedAt: now,
  });
}

export function assertPaymentsValid(state: OnboardingState): void {
  const errors = validatePayments(state.paymentMethods, state.mobileMoneyProvider);
  const first = Object.values(errors)[0];
  if (first) {
    throw new Error(first);
  }
}
