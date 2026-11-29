import type { OrderDraft } from "../types/order-draft";

export const demoOrders: OrderDraft[] = [
  {
    id: "CMD-DEMO-1042",
    idempotencyKey: "demo-1042",
    customerLabel: "Comptoir Plateau",
    channel: "sur-place",
    currency: "XOF",
    lines: [
      {
        id: "CMD-DEMO-1042-1",
        itemId: "plat-riz-poulet",
        nameSnapshot: "Riz au poulet",
        unitPriceCents: 1500,
        quantity: 2,
        options: [
          {
            groupId: "accompagnement",
            groupLabel: "Accompagnement",
            choiceId: "attieke",
            choiceLabel: "Attiéké",
            priceDeltaCents: 300,
          },
          {
            groupId: "sauce",
            groupLabel: "Sauce",
            choiceId: "piquante",
            choiceLabel: "Piquante",
            priceDeltaCents: 0,
          },
        ],
        instruction: "Sauce à part pour le deuxième plat.",
      },
    ],
    instruction: "Servir rapidement, deux couverts.",
    createdAt: "2026-11-29T10:15:00.000Z",
    statuses: {
      orderState: "CONFIRME",
      preparationState: "EN_PREPARATION",
      fulfilmentState: "NON_PREVUE",
      paymentState: "EN_ATTENTE",
    },
    history: [
      {
        id: "CMD-DEMO-1042-h1",
        label: "Commande enregistrée",
        detail: "Données fictives de démonstration.",
        createdAt: "2026-11-29T10:15:00.000Z",
      },
      {
        id: "CMD-DEMO-1042-h2",
        label: "Préparation commencée",
        detail: "Transition fictive pour montrer les états indépendants.",
        createdAt: "2026-11-29T10:22:00.000Z",
      },
    ],
  },
  {
    id: "CMD-DEMO-1041",
    idempotencyKey: "demo-1041",
    customerLabel: "Livraison Port de Cotonou",
    channel: "livraison",
    currency: "XOF",
    lines: [
      {
        id: "CMD-DEMO-1041-1",
        itemId: "plat-poulet-braise",
        nameSnapshot: "Poulet braisé",
        unitPriceCents: 2500,
        quantity: 3,
        options: [
          {
            groupId: "accompagnement",
            groupLabel: "Accompagnement",
            choiceId: "frites",
            choiceLabel: "Frites",
            priceDeltaCents: 0,
          },
          {
            groupId: "extra",
            groupLabel: "Suppléments",
            choiceId: "sauce",
            choiceLabel: "Sauce supplémentaire",
            priceDeltaCents: 300,
          },
        ],
        instruction: "Bien emballer les sauces séparément.",
      },
    ],
    instruction: "Déposer à l'accueil, appel avant arrivée.",
    createdAt: "2026-11-29T10:02:00.000Z",
    statuses: {
      orderState: "CONFIRME",
      preparationState: "PRETE",
      fulfilmentState: "A_LIVRER",
      paymentState: "CONFIRME_CAISSE",
    },
    history: [
      {
        id: "CMD-DEMO-1041-h1",
        label: "Commande enregistrée",
        detail: "Données fictives de démonstration.",
        createdAt: "2026-11-29T10:02:00.000Z",
      },
      {
        id: "CMD-DEMO-1041-h2",
        label: "Préparation terminée",
        detail: "La livraison reste à préparer manuellement.",
        createdAt: "2026-11-29T10:18:00.000Z",
      },
    ],
  },
  {
    id: "CMD-DEMO-1040",
    idempotencyKey: "demo-1040",
    customerLabel: "À emporter",
    channel: "a-emporter",
    currency: "XOF",
    lines: [
      {
        id: "CMD-DEMO-1040-1",
        itemId: "plat-attiekie-poisson",
        nameSnapshot: "Attiéké au poisson",
        unitPriceCents: 2200,
        quantity: 1,
        options: [
          {
            groupId: "sauce",
            groupLabel: "Sauce",
            choiceId: "citron",
            choiceLabel: "Citronnée",
            priceDeltaCents: 0,
          },
        ],
        instruction: "",
      },
    ],
    instruction: "",
    createdAt: "2026-11-29T09:45:00.000Z",
    statuses: {
      orderState: "CONFIRME",
      preparationState: "A_PREPARER",
      fulfilmentState: "NON_PREVUE",
      paymentState: "EN_ATTENTE",
    },
    history: [
      {
        id: "CMD-DEMO-1040-h1",
        label: "Commande enregistrée",
        detail: "Données fictives de démonstration.",
        createdAt: "2026-11-29T09:45:00.000Z",
      },
    ],
  },
];

export function findDemoOrder(id: string): OrderDraft | undefined {
  return demoOrders.find((order) => order.id === id);
}
