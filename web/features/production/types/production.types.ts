import type { OptionSelection } from "../../orders/types/order-draft";

export type ProductionServiceLabel = "Déjeuner" | "Dîner";

export type WasteReason =
  | "OVERPRODUCTION"
  | "SPOILAGE"
  | "PREPARATION_ERROR"
  | "CUSTOMER_RETURN"
  | "OTHER";

export type LeftoverDisposition = "SUIVI_INVENDU" | "PERTE";

export type ProductionPlanView = {
  id: string;
  productId: string;
  productName: string;
  serviceDate: string;
  serviceLabel: ProductionServiceLabel;
  suggestedQuantity: number;
  targetQuantity: number;
  capacityLimit: number | null;
  confirmedAt: string | null;
};

export type ProductionPlanDraft = ProductionPlanView & {
  idempotencyKey: string;
  local: true;
  createdAt: string;
};

export type ProductionBatchView = {
  id: string;
  planId: string;
  productId: string;
  lotCode: string | null;
  producedQuantity: number;
  preparedAt: string;
  bestBeforeAt: string | null;
};

export type ProductionLinkView = {
  id: string;
  batchId: string;
  orderId: string;
  orderItemId: string;
  customerLabel: string;
  reservedQuantity: number;
  soldQuantity: number;
  options: OptionSelection[];
  instruction: string;
};

export type LeftoverDeclarationView = {
  id: string;
  batchId: string;
  quantity: number;
  disposition: LeftoverDisposition;
  reason: WasteReason;
  declaredAt: string;
  local: boolean;
};

export type ProductionRecord = {
  id: string;
  idempotencyKey: string;
  planId: string;
  productId: string;
  productName: string;
  serviceDate: string;
  serviceLabel: ProductionServiceLabel;
  batch: ProductionBatchView;
  declarations: LeftoverDeclarationView[];
  createdAt: string;
};

export type ProductionLocalState = {
  plans: ProductionPlanDraft[];
  records: ProductionRecord[];
};

export type ProductionSummary = {
  suggestedQuantity: number;
  targetQuantity: number;
  preparedQuantity: number;
  soldQuantity: number;
  reservedQuantity: number;
  reservedPendingQuantity: number;
  unsoldQuantity: number;
  lostQuantity: number;
  remainingQuantity: number;
  toReviewQuantity: number;
  toPrepareQuantity: number;
  sourceOrderIds: string[];
  anticipated: boolean;
};

export type PreparationRow = {
  id: string;
  orderId: string;
  customerLabel: string;
  productName: string;
  quantity: number;
  options: OptionSelection[];
  instruction: string;
  preserved: boolean;
};
