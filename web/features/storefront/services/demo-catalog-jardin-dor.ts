/**
 * Données de démonstration du restaurant « Le Jardin d'Or ».
 * Aucune donnée client réelle : elles servent à éprouver la personnalisation
 * et l'isolation du storefront.
 */
import type {
  CatalogCategory,
  CatalogItem,
} from "../../catalog/types/catalog.types";

const createdAt = "2026-12-01T08:00:00.000Z";

export const jardinCategories: CatalogCategory[] = [
  {
    id: "jardin-cat-entrees",
    menuId: "menu-principal",
    name: "Entrées",
    position: 1,
    active: true,
    note: "Pour ouvrir le repas.",
    closures: [],
    origin: "demo",
    createdAt,
  },
  {
    id: "jardin-cat-plats",
    menuId: "menu-principal",
    name: "Plats",
    position: 2,
    active: true,
    note: "Les plats de la maison.",
    closures: [],
    origin: "demo",
    createdAt,
  },
  {
    id: "jardin-cat-desserts",
    menuId: "menu-principal",
    name: "Desserts",
    position: 3,
    active: true,
    note: "",
    closures: [],
    origin: "demo",
    createdAt,
  },
  {
    id: "jardin-cat-boissons",
    menuId: "menu-principal",
    name: "Boissons",
    position: 4,
    active: false,
    note: "Carte des boissons en révision avec la maison.",
    closures: [
      {
        at: "2026-12-05T10:00:00.000Z",
        reason: "Prix fournisseur à confirmer.",
        author: "Propriétaire",
      },
    ],
    origin: "demo",
    createdAt,
  },
];

function baseItem(
  input: Pick<CatalogItem, "id" | "name" | "description" | "categoryId" | "unitPriceCents"> &
    Partial<CatalogItem>,
): CatalogItem {
  return {
    currency: "XOF",
    optionGroups: [],
    prepMinutes: 20,
    availability: "DISPONIBLE",
    publicVisible: true,
    availabilityReason: "",
    availabilityHistory: [
      {
        at: createdAt,
        availability: "DISPONIBLE",
        reason: "Carte de démonstration.",
        author: "Propriétaire",
      },
    ],
    imagePath: "",
    ingredients: [],
    allergens: [],
    dietaryTags: [],
    origin: "demo",
    createdAt,
    updatedAt: createdAt,
    ...input,
  };
}

export const jardinItems: CatalogItem[] = [
  baseItem({
    id: "jardin-entree-avocat",
    name: "Avocat du marché",
    description: "Avocat, tomate, oignon doux, citron vert.",
    categoryId: "jardin-cat-entrees",
    unitPriceCents: 1500,
    prepMinutes: 10,
    ingredients: ["Avocat", "Tomate", "Oignon", "Citron"],
    dietaryTags: ["Végétarien"],
    imagePath: "/images/menu-salade-demo.jpg",
    galleryImagePaths: ["/images/menu-salade-demo.jpg"],
  }),
  baseItem({
    id: "jardin-entree-soupe",
    name: "Soupe de poisson",
    description: "Poisson frais, tomate, piment doux.",
    categoryId: "jardin-cat-entrees",
    unitPriceCents: 1800,
    prepMinutes: 15,
    ingredients: ["Poisson", "Tomate"],
    allergens: ["Poisson"],
    imagePath: "/images/menu-poisson-demo.jpg",
  }),
  baseItem({
    id: "jardin-plat-poulet",
    name: "Poulet braisé, riz parfumé",
    description: "Poulet mariné, riz, sauce tomate douce.",
    categoryId: "jardin-cat-plats",
    unitPriceCents: 2500,
    prepMinutes: 25,
    ingredients: ["Poulet", "Riz", "Tomate"],
    imagePath: "/images/chicken-braise-demo-plate.jpg",
    galleryImagePaths: [
      "/images/chicken-braise-demo-plate.jpg",
      "/images/chicken-braise-demo-rice.jpg",
      "/images/chicken-braise-demo-leg.jpg",
    ],
    optionGroups: [
      {
        id: "jardin-accompagnement",
        label: "Accompagnement",
        required: true,
        minSelections: 1,
        maxSelections: 1,
        choices: [
          { id: "jardin-acc-riz", label: "Riz parfumé", priceDeltaCents: 0 },
          { id: "jardin-acc-attieke", label: "Attiéké", priceDeltaCents: 200 },
          { id: "jardin-acc-frites", label: "Frites", priceDeltaCents: 300 },
        ],
      },
      {
        id: "jardin-sauce",
        label: "Sauce",
        required: false,
        minSelections: 0,
        maxSelections: 1,
        choices: [
          { id: "jardin-sauce-tomate", label: "Tomate douce", priceDeltaCents: 0 },
          { id: "jardin-sauce-piment", label: "Piment maison", priceDeltaCents: 0 },
        ],
      },
    ],
  }),
  baseItem({
    id: "jardin-plat-attieke",
    name: "Attiéké au poisson",
    description: "Attiéké, poisson grillé, tomate et oignon.",
    categoryId: "jardin-cat-plats",
    unitPriceCents: 2200,
    prepMinutes: 20,
    ingredients: ["Attiéké", "Poisson"],
    allergens: ["Poisson"],
    imagePath: "/images/menu-poisson-demo.jpg",
  }),
  baseItem({
    id: "jardin-plat-brochettes",
    name: "Brochettes de bœuf",
    description: "Bœuf grillé, oignon, piment doux.",
    categoryId: "jardin-cat-plats",
    unitPriceCents: 1800,
    prepMinutes: 18,
    availability: "INDISPONIBLE",
    availabilityReason: "Viande non reçue ce matin.",
    imagePath: "/images/menu-brochettes-demo.jpg",
  }),
  baseItem({
    id: "jardin-dessert-ananas",
    name: "Ananas rôti",
    description: "Ananas frais, sirop léger.",
    categoryId: "jardin-cat-desserts",
    unitPriceCents: 900,
    prepMinutes: 8,
    dietaryTags: ["Vegan"],
  }),
  baseItem({
    id: "jardin-dessert-masque",
    name: "Tarte du jour",
    description: "Préparée le matin, non publiée sur le site.",
    categoryId: "jardin-cat-desserts",
    unitPriceCents: 1200,
    publicVisible: false,
  }),
];
