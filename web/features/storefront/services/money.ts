import {
  supportedCurrencies,
  type Money,
  type SupportedCurrency,
} from "../types/money.types";

const minorUnitDigits: Record<SupportedCurrency, number> = {
  XOF: 0,
  EUR: 2,
  USD: 2,
};

export function isSupportedCurrency(value: string): value is SupportedCurrency {
  return (supportedCurrencies as readonly string[]).includes(value);
}

/**
 * Un montant reste un entier signé (les remboursements et corrections
 * peuvent être négatifs). Aucun arrondi n'est fait ici.
 */
export function assertMoney(money: Money): void {
  if (!Number.isSafeInteger(money.minorAmount)) {
    throw new Error("Le montant doit être un entier en unité minimale de la devise.");
  }
  if (!isSupportedCurrency(money.currency)) {
    throw new Error("Devise non prise en charge.");
  }
}

export function money(minorAmount: number, currency: SupportedCurrency): Money {
  const value: Money = { minorAmount, currency };
  assertMoney(value);
  return value;
}

export function addMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new Error("Impossible d'additionner deux devises différentes.");
  }
  return money(left.minorAmount + right.minorAmount, left.currency);
}

export function formatMoney(value: Money, locale = "fr-FR"): string {
  assertMoney(value);
  const digits = minorUnitDigits[value.currency];
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value.minorAmount / 10 ** digits);
}
