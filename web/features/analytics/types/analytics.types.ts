export type ReportOrderLine = {
  unitPriceCents: number;
  quantity: number;
  options: { priceDeltaCents: number }[];
};

export type ReportOrder = {
  id: string;
  createdAt: string;
  channel: "sur-place" | "a-emporter" | "livraison";
  statuses: {
    orderState: "BROUILLON_LOCAL" | "CONFIRME" | "ANNULE";
    paymentState: "EN_ATTENTE" | "CONFIRME_CAISSE" | "CONFIRME_PROVIDER" | "REMBOURSE";
  };
  lines: ReportOrderLine[];
};

export type ReportPayment = {
  id: string;
  orderId: string;
  method: "especes" | "mobile-money" | "carte" | "cheque";
  amountCents: number;
  status: "EN_ATTENTE" | "CONFIRME_CAISSE" | "CONFIRME_PROVIDER" | "ECHOUEE" | "REMBOURSEE";
  createdAt: string;
};

export type ReportPaymentCorrection = {
  id: string;
  paymentId: string;
  kind: "ANNULATION" | "REMBOURSEMENT";
  amountCents: number;
  reason: string;
  author: string;
  createdAt: string;
};

export type ReportCashSession = {
  id: string;
  openedAt: string;
  closedAt: string | null;
  status: "OUVERTE" | "CLOTUREE";
  differenceCents: number | null;
  countedAmountCents: number | null;
  theoreticalAmountCents: number | null;
  justification: string;
};

export type ReportProductionRecord = {
  id: string;
  serviceDate: string;
  serviceLabel: "Déjeuner" | "Dîner";
  productName: string;
  batch: { producedQuantity: number };
  declarations: {
    id: string;
    quantity: number;
    disposition: "SUIVI_INVENDU" | "PERTE";
    reason: string;
  }[];
};

export type ReportStockCount = {
  id: string;
  countedAt: string;
  lines: {
    differenceBaseUnits: number;
    explained: boolean;
    estimatedValueCents: number;
  }[];
};

export type JournalInput = {
  orders: ReportOrder[];
  payments: ReportPayment[];
  corrections: ReportPaymentCorrection[];
  cashSessions: ReportCashSession[];
  productionRecords: ReportProductionRecord[];
  stockCounts: ReportStockCount[];
};

export type PaymentMethodSummary = {
  method: ReportPayment["method"];
  confirmedCents: number;
  pendingCents: number;
};

export type JournalAlert = {
  id: string;
  label: string;
  detail: string;
  tone: "neutral" | "success" | "warning" | "danger";
};

export type JournalEntry = {
  id: string;
  at: string;
  section: "commandes" | "paiements" | "caisse" | "production" | "stock";
  label: string;
  detail: string;
  amountCents: number | null;
  quantity: number | null;
  tone: "neutral" | "success" | "warning" | "danger";
};

export type ServiceJournal = {
  day: string;
  completeness: {
    orders: boolean;
    payments: boolean;
    cash: boolean;
    production: boolean;
    stock: boolean;
  };
  orders: {
    confirmed: number;
    cancelled: number;
    drafts: number;
    confirmedValueCents: number;
  };
  payments: {
    confirmedCents: number;
    pendingCents: number;
    refundedCents: number;
    failedCents: number;
    byMethod: PaymentMethodSummary[];
  };
  corrections: {
    count: number;
    amountCents: number;
  };
  cash: {
    open: number;
    closed: number;
    uncheckedDifferences: number;
  };
  production: {
    preparedQuantity: number;
    trackedUnsoldQuantity: number;
    lostQuantity: number;
  };
  stock: {
    unexplainedLines: number;
    unexplainedValueCents: number;
  };
  alerts: JournalAlert[];
  entries: JournalEntry[];
};
