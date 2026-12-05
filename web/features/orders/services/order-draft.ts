import type { CatalogItem, CurrencyCode } from "../../catalog/types/catalog.types";
import type {
  HistoryEntry,
  OptionSelection,
  OrderChannel,
  OrderDraft,
  OrderLine,
  OrderStatuses,
} from "../types/order-draft";

const channelLabels: Record<OrderChannel, string> = {
  "sur-place": "Sur place",
  "a-emporter": "À emporter",
  livraison: "Livraison",
};

export function formatChannelLabel(channel: OrderChannel): string {
  return channelLabels[channel];
}

export function formatAmount(amountCents: number, currency: CurrencyCode): string {
  if (!Number.isInteger(amountCents)) {
    throw new Error("Un montant doit être exprimé en unités entières.");
  }
  if (currency !== "XOF") {
    throw new Error("Cette interface prend uniquement en charge le XOF.");
  }
  const amount = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amountCents);
  return `${amount} F`;
}

export function validateOptionSelections(item: CatalogItem, selections: OptionSelection[]): void {
  const knownGroups = new Map(item.optionGroups.map((group) => [group.id, group]));

  for (const selection of selections) {
    const group = knownGroups.get(selection.groupId);
    if (!group) {
      throw new Error(`Groupe d'option inconnu pour ${item.name}.`);
    }
    if (!group.choices.some((choice) => choice.id === selection.choiceId)) {
      throw new Error(`Choix inconnu pour ${group.label}.`);
    }
  }

  for (const group of item.optionGroups) {
    const selected = selections.filter((selection) => selection.groupId === group.id);
    if (selected.length < group.minSelections) {
      throw new Error(`Sélectionnez au moins ${group.minSelections} choix dans ${group.label}.`);
    }
    if (selected.length > group.maxSelections) {
      throw new Error(`Sélectionnez au plus ${group.maxSelections} choix dans ${group.label}.`);
    }
  }
}

export function buildOrderLine({
  id,
  item,
  quantity,
  selections,
  instruction,
}: {
  id: string;
  item: CatalogItem;
  quantity: number;
  selections: OptionSelection[];
  instruction: string;
}): OrderLine {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("La quantité doit être un nombre entier positif.");
  }
  validateOptionSelections(item, selections);

  const sortedSelections = [...selections].sort((left, right) => {
    const leftGroup = item.optionGroups.findIndex((group) => group.id === left.groupId);
    const rightGroup = item.optionGroups.findIndex((group) => group.id === right.groupId);
    return leftGroup - rightGroup;
  });

  return {
    id,
    itemId: item.id,
    nameSnapshot: item.name,
    imagePathsSnapshot: [...new Set([item.imagePath, ...(item.galleryImagePaths ?? [])].map((path) => path.trim()).filter(Boolean))],
    unitPriceCents: item.unitPriceCents,
    quantity,
    options: sortedSelections,
    instruction: instruction.trim(),
  };
}

export function calculateLineTotalCents(line: OrderLine): number {
  const optionsTotal = line.options.reduce((total, option) => total + option.priceDeltaCents, 0);
  return (line.unitPriceCents + optionsTotal) * line.quantity;
}

export function calculateOrderTotalCents(lines: OrderLine[]): number {
  return lines.reduce((total, line) => total + calculateLineTotalCents(line), 0);
}

export function createOrderDraft({
  id,
  idempotencyKey,
  customerLabel,
  channel,
  lines,
  instruction,
  createdAt,
}: {
  id: string;
  idempotencyKey: string;
  customerLabel: string;
  channel: OrderChannel;
  lines: OrderLine[];
  instruction: string;
  createdAt: string;
}): OrderDraft {
  if (customerLabel.trim().length === 0) {
    throw new Error("Indiquez le client ou le libellé du service.");
  }
  if (lines.length === 0) {
    throw new Error("Ajoutez au moins une ligne de commande.");
  }

  const statuses: OrderStatuses = {
    orderState: "BROUILLON_LOCAL",
    preparationState: "NON_TRANSMISE",
    fulfilmentState: "NON_PREVUE",
    paymentState: "EN_ATTENTE",
  };
  const history: HistoryEntry[] = [
    {
      id: `${id}-creation`,
      label: "Brouillon créé ici",
      detail: "Aucune donnée n'a quitté cet appareil.",
      createdAt,
    },
  ];

  return {
    id,
    idempotencyKey,
    customerLabel: customerLabel.trim(),
    channel,
    currency: "XOF",
    lines,
    instruction: instruction.trim(),
    createdAt,
    statuses,
    history,
  };
}

export function buildPreparationTicket(order: OrderDraft) {
  return {
    orderId: order.id,
    customerLabel: order.customerLabel,
    channelLabel: formatChannelLabel(order.channel),
    lines: order.lines.map((line) => ({
      name: line.nameSnapshot,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents,
      options: line.options.map((option) =>
        option.priceDeltaCents > 0
          ? `${option.groupLabel} : ${option.choiceLabel} (+${formatAmount(option.priceDeltaCents, order.currency)})`
          : `${option.groupLabel} : ${option.choiceLabel}`,
      ),
      instruction: line.instruction,
    })),
    instruction: order.instruction,
    totalCents: calculateOrderTotalCents(order.lines),
  };
}
