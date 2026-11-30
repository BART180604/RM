import type {
  JournalAlert,
  JournalEntry,
  JournalInput,
  PaymentMethodSummary,
  ReportCashSession,
  ReportOrder,
  ReportPayment,
  ServiceJournal,
} from "../types/analytics.types";

const serviceTimeZone = "Africa/Porto-Novo";

const methods: ReportPayment["method"][] = ["especes", "mobile-money", "carte", "cheque"];

const methodLabels: Record<ReportPayment["method"], string> = {
  especes: "Espèces",
  "mobile-money": "Mobile money",
  carte: "Carte",
  cheque: "Chèque",
};

function assertCents(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} doit être un montant entier positif en centimes.`);
  }
}

function assertSignedCents(value: number, label: string): void {
  if (!Number.isInteger(value)) {
    throw new Error(`${label} doit être un écart entier en centimes.`);
  }
}

export function serviceDay(at: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: serviceTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(at));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function formatJournalDay(day: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00.000Z`));
}

export function reportMethodLabel(method: ReportPayment["method"]): string {
  return methodLabels[method];
}

export function orderTotalCents(order: ReportOrder): number {
  return order.lines.reduce((total, line) => {
    assertCents(line.unitPriceCents, "Prix unitaire");
    assertCents(line.quantity, "Quantité");
    const optionsCents = line.options.reduce((sum, option) => {
      assertCents(option.priceDeltaCents, "Option");
      return sum + option.priceDeltaCents;
    }, 0);
    return total + (line.unitPriceCents + optionsCents) * line.quantity;
  }, 0);
}

function confirmedPayment(payment: ReportPayment): boolean {
  return payment.status === "CONFIRME_CAISSE" || payment.status === "CONFIRME_PROVIDER";
}

function cashSessionDay(session: ReportCashSession): string {
  return serviceDay(session.closedAt ?? session.openedAt);
}

function emptyByMethod(): PaymentMethodSummary[] {
  return methods.map((method) => ({ method, confirmedCents: 0, pendingCents: 0 }));
}

function uncheckedDifference(session: ReportCashSession): boolean {
  if (session.status !== "CLOTUREE" || session.differenceCents === null) {
    return false;
  }
  return session.differenceCents !== 0 && session.justification.trim().length === 0;
}

function buildAlerts(journal: ServiceJournal): JournalAlert[] {
  const alerts: JournalAlert[] = [];
  const hasData = Object.values(journal.completeness).some(Boolean);

  if (!hasData) {
    alerts.push({
      id: `ALERT-${journal.day}-EMPTY`,
      label: "Jour sans écriture locale",
      detail: "Aucune donnée enregistrée localement pour ce jour. Le rapport peut être vide sans erreur.",
      tone: "neutral",
    });
    return alerts;
  }

  if (journal.payments.pendingCents > 0) {
    alerts.push({
      id: `ALERT-${journal.day}-PENDING`,
      label: "Encaissements en attente",
      detail: "Ces montants ne sont pas comptés comme encaissés dans ce journal.",
      tone: "warning",
    });
  }
  if (journal.payments.refundedCents > 0 || journal.corrections.count > 0) {
    alerts.push({
      id: `ALERT-${journal.day}-CORRECTIONS`,
      label: "Corrections conservées",
      detail: "Les remboursements et annulations restent lisibles à côté des paiements d'origine.",
      tone: "warning",
    });
  }
  if (journal.cash.uncheckedDifferences > 0) {
    alerts.push({
      id: `ALERT-${journal.day}-CASH`,
      label: "Écart de caisse sans motif",
      detail: "Une clôture présente un écart non justifié dans les écritures locales.",
      tone: "danger",
    });
  }
  if (journal.stock.unexplainedLines > 0) {
    alerts.push({
      id: `ALERT-${journal.day}-STOCK`,
      label: "Écarts d'inventaire à expliquer",
      detail: "La valeur affichée est estimée ; elle ne constitue pas une perte confirmée.",
      tone: "warning",
    });
  }
  if (journal.production.lostQuantity > 0) {
    alerts.push({
      id: `ALERT-${journal.day}-LOSS`,
      label: "Pertes déclarées",
      detail: "L'invendu suivi n'est pas reclassé automatiquement en perte.",
      tone: "warning",
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: `ALERT-${journal.day}-CLEAR`,
      label: "Aucun écart détecté",
      detail: "Lecture limitée aux écritures locales affichées, pas une réconciliation serveur.",
      tone: "success",
    });
  }
  return alerts;
}

export function buildServiceJournal(input: JournalInput, day: string): ServiceJournal {
  const orders = input.orders.filter((order) => serviceDay(order.createdAt) === day);
  const payments = input.payments.filter((payment) => serviceDay(payment.createdAt) === day);
  const corrections = input.corrections.filter(
    (correction) => serviceDay(correction.createdAt) === day,
  );
  const cashSessions = input.cashSessions.filter((session) => cashSessionDay(session) === day);
  const productionRecords = input.productionRecords.filter(
    (record) => record.serviceDate === day,
  );
  const stockCounts = input.stockCounts.filter((count) => serviceDay(count.countedAt) === day);

  const confirmedOrders = orders.filter((order) => order.statuses.orderState === "CONFIRME");
  const confirmedValueCents = confirmedOrders.reduce(
    (total, order) => total + orderTotalCents(order),
    0,
  );
  assertCents(confirmedValueCents, "Valeur des commandes");

  const byMethod = emptyByMethod();
  let confirmedCents = 0;
  let pendingCents = 0;
  let refundedCents = 0;
  let failedCents = 0;
  let confirmedPaymentCount = 0;

  for (const payment of payments) {
    assertCents(payment.amountCents, "Paiement");
    const method = byMethod.find((item) => item.method === payment.method);
    if (!method) {
      continue;
    }
    if (confirmedPayment(payment)) {
      confirmedCents += payment.amountCents;
      confirmedPaymentCount += 1;
      method.confirmedCents += payment.amountCents;
    } else if (payment.status === "EN_ATTENTE") {
      pendingCents += payment.amountCents;
      method.pendingCents += payment.amountCents;
    } else if (payment.status === "REMBOURSEE") {
      refundedCents += payment.amountCents;
    } else if (payment.status === "ECHOUEE") {
      failedCents += payment.amountCents;
    }
  }

  const correctionAmountCents = corrections.reduce((total, correction) => {
    assertCents(correction.amountCents, "Correction");
    return total + correction.amountCents;
  }, 0);

  const openCash = cashSessions.filter((session) => session.status === "OUVERTE").length;
  const closedCash = cashSessions.filter((session) => session.status === "CLOTUREE").length;
  const uncheckedCash = cashSessions.filter(uncheckedDifference).length;

  const preparedQuantity = productionRecords.reduce(
    (total, record) => total + record.batch.producedQuantity,
    0,
  );
  const trackedUnsoldQuantity = productionRecords.reduce(
    (total, record) =>
      total +
      record.declarations
        .filter((declaration) => declaration.disposition === "SUIVI_INVENDU")
        .reduce((sum, declaration) => sum + declaration.quantity, 0),
    0,
  );
  const lostQuantity = productionRecords.reduce(
    (total, record) =>
      total +
      record.declarations
        .filter((declaration) => declaration.disposition === "PERTE")
        .reduce((sum, declaration) => sum + declaration.quantity, 0),
    0,
  );

  const unexplainedLines = stockCounts.reduce(
    (total, count) =>
      total + count.lines.filter((line) => !line.explained && line.differenceBaseUnits !== 0).length,
    0,
  );
  const unexplainedValueCents = stockCounts.reduce(
    (total, count) =>
      total +
      count.lines
        .filter((line) => !line.explained && line.differenceBaseUnits !== 0)
        .reduce((sum, line) => {
          assertCents(line.estimatedValueCents, "Valeur estimée d'un écart");
          return sum + line.estimatedValueCents;
        }, 0),
    0,
  );

  const journal: ServiceJournal = {
    day,
    completeness: {
      orders: orders.length > 0,
      payments: payments.length > 0,
      cash: cashSessions.length > 0,
      production: productionRecords.length > 0,
      stock: stockCounts.length > 0,
    },
    orders: {
      confirmed: confirmedOrders.length,
      cancelled: orders.filter((order) => order.statuses.orderState === "ANNULE").length,
      drafts: orders.filter((order) => order.statuses.orderState === "BROUILLON_LOCAL").length,
      confirmedValueCents,
    },
    payments: {
      confirmedCents,
      pendingCents,
      refundedCents,
      failedCents,
      byMethod,
    },
    corrections: {
      count: corrections.length,
      amountCents: correctionAmountCents,
    },
    cash: {
      open: openCash,
      closed: closedCash,
      uncheckedDifferences: uncheckedCash,
    },
    production: {
      preparedQuantity,
      trackedUnsoldQuantity,
      lostQuantity,
    },
    stock: {
      unexplainedLines,
      unexplainedValueCents,
    },
    alerts: [],
    entries: [],
  };

  journal.alerts = buildAlerts(journal);

  const entries: JournalEntry[] = [];
  if (orders.length > 0) {
    entries.push({
      id: `ENTRY-${day}-ORDERS`,
      at: `${day}T08:00:00.000Z`,
      section: "commandes",
      label: "Commandes du jour",
      detail: `${journal.orders.drafts} brouillon(s), ${journal.orders.cancelled} annulation(s). La valeur ne comprend que les commandes confirmées.`,
      amountCents: confirmedValueCents,
      quantity: confirmedOrders.length,
      tone: confirmedOrders.length > 0 ? "success" : "warning",
    });
  }
  if (payments.length > 0) {
    entries.push({
      id: `ENTRY-${day}-PAYMENTS`,
      at: `${day}T09:00:00.000Z`,
      section: "paiements",
      label: "Encaissements confirmés",
      detail: "Montants en attente, remboursés et échoués restent séparés de l'encaissement confirmé.",
      amountCents: confirmedCents,
      quantity: confirmedPaymentCount,
      tone: pendingCents > 0 ? "warning" : "success",
    });
  }
  if (corrections.length > 0) {
    entries.push({
      id: `ENTRY-${day}-CORRECTIONS`,
      at: `${day}T10:00:00.000Z`,
      section: "paiements",
      label: "Corrections tracées",
      detail: "Annulations et remboursements conservent le paiement d'origine.",
      amountCents: correctionAmountCents,
      quantity: corrections.length,
      tone: "warning",
    });
  }
  for (const session of cashSessions) {
    const at = session.closedAt ?? session.openedAt;
    const difference = session.differenceCents;
    if (difference !== null) {
      assertSignedCents(difference, "Écart de caisse");
    }
    entries.push({
      id: `ENTRY-${session.id}`,
      at,
      section: "caisse",
      label: session.status === "CLOTUREE" ? "Clôture de caisse" : "Caisse ouverte",
      detail:
        difference === null
          ? "Solde non arrêté : aucune clôture n'est affirmée."
          : uncheckedDifference(session)
            ? "Écart sans motif : à expliquer avant toute validation."
            : session.justification || "Écart justifié ou solde conforme.",
      amountCents: difference,
      quantity: null,
      tone: uncheckedDifference(session) ? "danger" : session.status === "OUVERTE" ? "warning" : "success",
    });
  }
  if (productionRecords.length > 0) {
    entries.push({
      id: `ENTRY-${day}-PRODUCTION`,
      at: `${day}T11:00:00.000Z`,
      section: "production",
      label: "Production du service",
      detail: `${trackedUnsoldQuantity} portion(s) en invendu suivi, ${lostQuantity} en perte déclarée. Aucune revente automatique.`,
      amountCents: null,
      quantity: preparedQuantity,
      tone: lostQuantity > 0 ? "warning" : "neutral",
    });
  }
  for (const count of stockCounts) {
    const unexplained = count.lines.filter(
      (line) => !line.explained && line.differenceBaseUnits !== 0,
    );
    if (unexplained.length === 0) {
      continue;
    }
    entries.push({
      id: `ENTRY-${count.id}`,
      at: count.countedAt,
      section: "stock",
      label: "Écart d'inventaire",
      detail: "Valeur estimée à partir du coût des ingrédients, pas une perte confirmée.",
      amountCents: unexplainedValueCents,
      quantity: unexplained.length,
      tone: "warning",
    });
  }

  journal.entries = entries.sort((left, right) => left.at.localeCompare(right.at));
  return journal;
}
