export type StockUnit = "g" | "ml" | "pièce";

export type RecordOrigin = "demo" | "local";

export type MovementType = "ENTREE" | "CONSOMMATION" | "PERTE" | "AJUSTEMENT";

export type StockMovement = {
  id: string;
  ingredientId: string;
  type: MovementType;
  deltaBaseUnits: number;
  reason: string;
  actor: string;
  at: string;
  origin: RecordOrigin;
};

export type Ingredient = {
  id: string;
  name: string;
  unit: StockUnit;
  category: string;
  thresholdBaseUnits: number;
  costPerUnitCents: number;
  supplier: string;
  active: boolean;
  origin: RecordOrigin;
};

export type InventoryCountLine = {
  ingredientId: string;
  countedBaseUnits: number;
  note: string;
};

export type InventoryCount = {
  id: string;
  countedAt: string;
  actor: string;
  lines: InventoryCountLine[];
  origin: RecordOrigin;
};

export type RecipeItem = {
  ingredientId: string;
  quantityBaseUnits: number;
};

export type Recipe = {
  id: string;
  name: string;
  servings: number;
  items: RecipeItem[];
  note: string;
  origin: RecordOrigin;
};

export type InventoryState = {
  ingredients: Ingredient[];
  movements: StockMovement[];
  counts: InventoryCount[];
  recipes: Recipe[];
};

export type StockStatus = "OK" | "BAS" | "RUPTURE" | "INCOHERENT";

export type StockReading = {
  ingredient: Ingredient;
  theoreticalBaseUnits: number;
  status: StockStatus;
  label: string;
};

export type VarianceLine = {
  ingredient: Ingredient;
  theoreticalBaseUnits: number;
  countedBaseUnits: number;
  differenceBaseUnits: number;
  estimatedValueCents: number;
  explained: boolean;
};
