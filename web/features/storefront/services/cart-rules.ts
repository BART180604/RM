import { addMoney, money } from "./money";
import type { Money } from "../types/money.types";
import type { CartLine, CartSelection } from "../types/cart.types";
import type { PublicCatalogItem } from "../types/catalog.types";

export const maxLineQuantity = 20;

export function resolveSelections(
  item: PublicCatalogItem,
  choiceIds: readonly string[],
): { selections: CartSelection[]; errors: string[] } {
  const errors: string[] = [];
  const unique = new Set(choiceIds);
  const known = new Set(item.optionGroups.flatMap((group) => group.choices.map((choice) => choice.id)));

  for (const id of unique) {
    if (!known.has(id)) {
      errors.push("Un choix ne fait pas partie de ce plat.");
    }
  }

  const selections: CartSelection[] = [];
  for (const group of item.optionGroups) {
    const chosen = group.choices.filter((choice) => unique.has(choice.id));
    if (chosen.length < group.minSelections) {
      errors.push(`${group.label} : ${group.minSelections} choix minimum.`);
    }
    if (chosen.length > group.maxSelections) {
      errors.push(`${group.label} : ${group.maxSelections} choix maximum.`);
    }
    for (const choice of chosen) {
      selections.push({
        groupId: group.id,
        groupLabel: group.label,
        choiceId: choice.id,
        choiceLabel: choice.label,
        priceDelta: money(choice.priceDeltaCents, item.price.currency),
      });
    }
  }

  return { selections, errors };
}

export function assertQuantity(quantity: number): number {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > maxLineQuantity) {
    throw new Error(`La quantité doit être un entier entre 1 et ${maxLineQuantity}.`);
  }
  return quantity;
}

/**
 * Construit une ligne de panier à partir du plat côté serveur ou client :
 * le prix vient toujours du catalogue, jamais d'un montant soumis.
 */
export function buildCartLine(input: {
  id: string;
  item: PublicCatalogItem;
  selections: readonly CartSelection[];
  quantity: number;
  instruction?: string;
}): CartLine {
  const quantity = assertQuantity(input.quantity);
  const currency = input.item.price.currency;
  if (input.selections.some((selection) => selection.priceDelta.currency !== currency)) {
    throw new Error("Les options et le plat doivent partager la même devise.");
  }
  const unitWithOptions = input.selections.reduce<Money>(
    (total, selection) => addMoney(total, selection.priceDelta),
    input.item.price,
  );
  const lineTotal = money(unitWithOptions.minorAmount * quantity, currency);

  return {
    id: input.id,
    itemId: input.item.id,
    name: input.item.name,
    imagePath: input.item.imagePath,
    unitPrice: input.item.price,
    unitWithOptions,
    quantity,
    selections: input.selections,
    instruction: (input.instruction ?? "").trim().slice(0, 500),
    lineTotal,
  };
}

function assertSameCurrency(lines: readonly CartLine[]): void {
  const currencies = new Set(lines.map((line) => line.lineTotal.currency));
  if (currencies.size > 1) {
    throw new Error("Un panier ne peut pas mélanger plusieurs devises.");
  }
}

export function addLine(lines: readonly CartLine[], line: CartLine): CartLine[] {
  assertSameCurrency([...lines, line]);
  return [...lines, line];
}

export function changeQuantity(
  lines: readonly CartLine[],
  lineId: string,
  quantity: number,
): CartLine[] {
  if (quantity === 0) {
    return removeLine(lines, lineId);
  }
  const nextQuantity = assertQuantity(quantity);
  return lines.map((line) =>
    line.id === lineId
      ? {
          ...line,
          quantity: nextQuantity,
          lineTotal: money(line.unitWithOptions.minorAmount * nextQuantity, line.lineTotal.currency),
        }
      : line,
  );
}

export function removeLine(lines: readonly CartLine[], lineId: string): CartLine[] {
  return lines.filter((line) => line.id !== lineId);
}

export function cartTotals(
  lines: readonly CartLine[],
  fallbackCurrency: Money["currency"] = "XOF",
): Money {
  assertSameCurrency(lines);
  return lines.reduce<Money>(
    (total, line) => addMoney(total, line.lineTotal),
    money(0, lines[0]?.lineTotal.currency ?? fallbackCurrency),
  );
}
