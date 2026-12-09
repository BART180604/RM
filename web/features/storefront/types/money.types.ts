export const supportedCurrencies = ["XOF", "EUR", "USD"] as const;
export type SupportedCurrency = (typeof supportedCurrencies)[number];

/**
 * Montant entier dans la plus petite unité de la devise
 * (XOF : 1 = 1 franc CFA, sans décimale ; EUR/USD : 1 = 1 centime).
 * Jamais de flottant pour l'argent, jamais de nom dépendant du XOF seul.
 */
export type Money = {
  minorAmount: number;
  currency: SupportedCurrency;
};
