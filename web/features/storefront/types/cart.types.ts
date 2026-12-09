import type { Money } from "./money.types";

export type CartSelection = {
  groupId: string;
  groupLabel: string;
  choiceId: string;
  choiceLabel: string;
  priceDelta: Money;
};

export type CartLine = {
  id: string;
  itemId: string;
  name: string;
  imagePath: string | null;
  unitPrice: Money;
  unitWithOptions: Money;
  quantity: number;
  selections: readonly CartSelection[];
  instruction: string;
  lineTotal: Money;
};

/** Ligne soumise par le navigateur : jamais son prix, seulement ses choix. */
export type SubmittedCartLine = {
  itemId: string;
  quantity: number;
  choiceIds: readonly string[];
  instruction: string;
};
