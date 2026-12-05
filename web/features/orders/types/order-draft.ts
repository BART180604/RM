import type { CurrencyCode } from "../../catalog/types/catalog.types";

export type OrderChannel = "sur-place" | "a-emporter" | "livraison";

export type OrderStatuses = {
  orderState: "BROUILLON_LOCAL" | "CONFIRME" | "ANNULE";
  preparationState: "NON_TRANSMISE" | "A_PREPARER" | "EN_PREPARATION" | "PRETE";
  fulfilmentState: "NON_PREVUE" | "A_LIVRER" | "EN_ROUTE" | "LIVREE";
  paymentState: "EN_ATTENTE" | "CONFIRME_CAISSE" | "CONFIRME_PROVIDER" | "REMBOURSE";
};

export type OptionSelection = {
  groupId: string;
  groupLabel: string;
  choiceId: string;
  choiceLabel: string;
  priceDeltaCents: number;
};

export type OrderLine = {
  id: string;
  itemId: string;
  nameSnapshot: string;
  imagePathsSnapshot?: string[];
  unitPriceCents: number;
  quantity: number;
  options: OptionSelection[];
  instruction: string;
};

export type HistoryEntry = {
  id: string;
  label: string;
  detail: string;
  createdAt: string;
};

export type OrderDraft = {
  id: string;
  idempotencyKey: string;
  customerLabel: string;
  channel: OrderChannel;
  currency: CurrencyCode;
  lines: OrderLine[];
  instruction: string;
  createdAt: string;
  statuses: OrderStatuses;
  history: HistoryEntry[];
};
