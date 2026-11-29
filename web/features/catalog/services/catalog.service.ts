import type { CatalogItem } from "../types/catalog.types";

export const demoCatalog: CatalogItem[] = [
  {
    id: "plat-riz-poulet",
    name: "Riz au poulet",
    description: "Riz parfumé, poulet braisé et saucetomate douce.",
    category: "Plats",
    unitPriceCents: 1500,
    currency: "XOF",
    optionGroups: [
      {
        id: "accompagnement",
        label: "Accompagnement",
        required: true,
        minSelections: 1,
        maxSelections: 1,
        choices: [
          { id: "riz", label: "Riz", priceDeltaCents: 0 },
          { id: "attieke", label: "Attiéké", priceDeltaCents: 300 },
          { id: "pates", label: "Pâtes", priceDeltaCents: 400 },
        ],
      },
      {
        id: "sauce",
        label: "Sauce",
        required: false,
        minSelections: 0,
        maxSelections: 1,
        choices: [
          { id: "douce", label: "Douce", priceDeltaCents: 0 },
          { id: "piquante", label: "Piquante", priceDeltaCents: 0 },
        ],
      },
      {
        id: "extra",
        label: "Suppléments",
        required: false,
        minSelections: 0,
        maxSelections: 2,
        choices: [
          { id: "oeuf", label: "Œuf", priceDeltaCents: 300 },
          { id: "viande", label: "Viande supplémentaire", priceDeltaCents: 1000 },
          { id: "avocat", label: "Avocat", priceDeltaCents: 500 },
        ],
      },
    ],
  },
  {
    id: "plat-poulet-braise",
    name: "Poulet braisé",
    description: "Poulet entier braisé, frites et salade fraîche.",
    category: "Plats",
    unitPriceCents: 2500,
    currency: "XOF",
    optionGroups: [
      {
        id: "accompagnement",
        label: "Accompagnement",
        required: true,
        minSelections: 1,
        maxSelections: 1,
        choices: [
          { id: "frites", label: "Frites", priceDeltaCents: 0 },
          { id: "riz", label: "Riz", priceDeltaCents: 0 },
          { id: "attieke", label: "Attiéké", priceDeltaCents: 300 },
        ],
      },
      {
        id: "extra",
        label: "Suppléments",
        required: false,
        minSelections: 0,
        maxSelections: 1,
        choices: [
          { id: "sauce", label: "Sauce supplémentaire", priceDeltaCents: 300 },
          { id: "legumes", label: "Légumes", priceDeltaCents: 500 },
        ],
      },
    ],
  },
  {
    id: "plat-attiekie-poisson",
    name: "Attiéké au poisson",
    description: "Attiéké, poisson grillé et sauce citronnée.",
    category: "Plats",
    unitPriceCents: 2200,
    currency: "XOF",
    optionGroups: [
      {
        id: "sauce",
        label: "Sauce",
        required: true,
        minSelections: 1,
        maxSelections: 1,
        choices: [
          { id: "citron", label: "Citronnée", priceDeltaCents: 0 },
          { id: "piment", label: "Pimentée", priceDeltaCents: 0 },
        ],
      },
      {
        id: "extra",
        label: "Suppléments",
        required: false,
        minSelections: 0,
        maxSelections: 2,
        choices: [
          { id: "poisson", label: "Poisson supplémentaire", priceDeltaCents: 1200 },
          { id: "oeuf", label: "Œuf", priceDeltaCents: 300 },
        ],
      },
    ],
  },
  {
    id: "plat-salade",
    name: "Salade du jour",
    description: "Salade fraîche, tomates, concombres et vinaigrette.",
    category: "Léger",
    unitPriceCents: 1200,
    currency: "XOF",
    optionGroups: [
      {
        id: "extra",
        label: "Suppléments",
        required: false,
        minSelections: 0,
        maxSelections: 2,
        choices: [
          { id: "poulet", label: "Poulet", priceDeltaCents: 800 },
          { id: "oeuf", label: "Œuf", priceDeltaCents: 300 },
          { id: "avocat", label: "Avocat", priceDeltaCents: 500 },
        ],
      },
    ],
  },
];

export function findCatalogItem(id: string): CatalogItem | undefined {
  return demoCatalog.find((item) => item.id === id);
}
