export type XofCurrency = "XOF";

export function assertXofAmount(
  amountCents: number,
  currency: XofCurrency = "XOF",
  label = "Montant",
): void {
  if (!Number.isInteger(amountCents)) {
    throw new Error(`${label} doit être exprimé en unités entières.`);
  }
  if (currency !== "XOF") {
    throw new Error("Seule la devise XOF est prise en charge dans cet aperçu.");
  }
}

export function formatXofAmount(amountCents: number, currency: XofCurrency = "XOF"): string {
  assertXofAmount(amountCents, currency);
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amountCents)} F`;
}
