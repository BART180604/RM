import { assertXofAmount } from "@/shared/utils/formatPrice";
import type {
  Ingredient,
  InventoryCount,
  InventoryCountLine,
  MovementType,
  Recipe,
  StockMovement,
  StockReading,
  StockStatus,
  StockUnit,
  VarianceLine,
} from "../types/inventory.types";

const movementTypes: MovementType[] = ["ENTREE", "CONSOMMATION", "PERTE", "AJUSTEMENT"];

const statusLabels: Record<StockStatus, string> = {
  OK: "Stock cohérent",
  BAS: "Seuil bas atteint",
  RUPTURE: "Rupture constatée",
  INCOHERENT: "Quantité incohérente — à vérifier",
};

export function movementTypeLabel(type: MovementType): string {
  const labels: Record<MovementType, string> = {
    ENTREE: "Entrée",
    CONSOMMATION: "Consommation",
    PERTE: "Perte",
    AJUSTEMENT: "Ajustement",
  };
  return labels[type];
}

export function formatQuantity(baseUnits: number, unit: StockUnit): string {
  const suffix = unit === "pièce" ? (Math.abs(baseUnits) > 1 ? "pièces" : "pièce") : unit;
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(baseUnits)} ${suffix}`;
}

export function theoreticalStock(ingredientId: string, movements: StockMovement[]): number {
  return movements
    .filter((movement) => movement.ingredientId === ingredientId)
    .reduce((total, movement) => total + movement.deltaBaseUnits, 0);
}

export function readStock(ingredient: Ingredient, movements: StockMovement[]): StockReading {
  const theoreticalBaseUnits = theoreticalStock(ingredient.id, movements);
  let status: StockStatus = "OK";

  if (theoreticalBaseUnits < 0) {
    status = "INCOHERENT";
  } else if (theoreticalBaseUnits === 0) {
    status = "RUPTURE";
  } else if (theoreticalBaseUnits <= ingredient.thresholdBaseUnits) {
    status = "BAS";
  }

  return {
    ingredient,
    theoreticalBaseUnits,
    status,
    label: statusLabels[status],
  };
}

export function stockTone(status: StockStatus): "success" | "warning" | "danger" {
  if (status === "OK") {
    return "success";
  }
  if (status === "INCOHERENT" || status === "RUPTURE") {
    return "danger";
  }
  return "warning";
}

export function recordMovement({
  id,
  ingredientId,
  type,
  deltaBaseUnits,
  reason,
  actor,
  at,
}: {
  id: string;
  ingredientId: string;
  type: MovementType;
  deltaBaseUnits: number;
  reason: string;
  actor: string;
  at: string;
}): StockMovement {
  if (!movementTypes.includes(type)) {
    throw new Error("Type de mouvement inconnu.");
  }
  if (!Number.isInteger(deltaBaseUnits) || deltaBaseUnits === 0) {
    throw new Error("Indiquez une quantité entière non nulle.");
  }
  if (type === "ENTREE" && deltaBaseUnits < 0) {
    throw new Error("Une entrée ne peut pas être négative.");
  }
  if ((type === "CONSOMMATION" || type === "PERTE") && deltaBaseUnits < 0) {
    throw new Error("Saisissez une quantité positive ; la sortie sera enregistrée en négatif.");
  }
  if (reason.trim().length < 3) {
    throw new Error("Indiquez un motif d'au moins trois caractères.");
  }
  if (actor.trim().length < 2) {
    throw new Error("Indiquez l'auteur du mouvement.");
  }
  if (ingredientId.trim().length === 0) {
    throw new Error("Sélectionnez un ingrédient.");
  }

  return {
    id,
    ingredientId,
    type,
    deltaBaseUnits: type === "CONSOMMATION" || type === "PERTE" ? -Math.abs(deltaBaseUnits) : deltaBaseUnits,
    reason: reason.trim(),
    actor: actor.trim(),
    at,
    origin: "local",
  };
}

export function computeVariance(
  lines: InventoryCountLine[],
  ingredients: Ingredient[],
  movements: StockMovement[],
): VarianceLine[] {
  return lines.flatMap((line) => {
    const ingredient = ingredients.find((item) => item.id === line.ingredientId);
    if (!ingredient) {
      return [];
    }
    assertXofAmount(ingredient.costPerUnitCents, "XOF", "Coût unitaire");
    if (!Number.isInteger(line.countedBaseUnits) || line.countedBaseUnits < 0) {
      throw new Error(`Le comptage de ${ingredient.name} doit être un entier positif.`);
    }
    const theoreticalBaseUnits = theoreticalStock(ingredient.id, movements);
    const differenceBaseUnits = line.countedBaseUnits - theoreticalBaseUnits;
    return [
      {
        ingredient,
        theoreticalBaseUnits,
        countedBaseUnits: line.countedBaseUnits,
        differenceBaseUnits,
        estimatedValueCents: Math.abs(differenceBaseUnits) * ingredient.costPerUnitCents,
        explained: differenceBaseUnits === 0 || line.note.trim().length > 0,
      },
    ];
  });
}

export function assertValidInventoryCount({
  lines,
  ingredients,
  movements,
  actor,
}: {
  lines: InventoryCountLine[];
  ingredients: Ingredient[];
  movements: StockMovement[];
  actor: string;
}): void {
  if (actor.trim().length < 2) {
    throw new Error("Indiquez la personne qui a compté le stock.");
  }
  if (lines.length === 0) {
    throw new Error("Ajoutez au moins un ingrédient compté.");
  }
  const seen = new Set<string>();
  for (const line of lines) {
    if (seen.has(line.ingredientId)) {
      throw new Error("Un ingrédient ne peut pas être compté deux fois.");
    }
    seen.add(line.ingredientId);
  }
  const variances = computeVariance(lines, ingredients, movements);
  const unexplained = variances.find((line) => !line.explained);
  if (unexplained) {
    throw new Error(`Expliquez l'écart constaté sur ${unexplained.ingredient.name}.`);
  }
}

export function createInventoryCount({
  id,
  countedAt,
  actor,
  lines,
  ingredients,
  movements,
}: {
  id: string;
  countedAt: string;
  actor: string;
  lines: InventoryCountLine[];
  ingredients: Ingredient[];
  movements: StockMovement[];
}): InventoryCount {
  assertValidInventoryCount({ lines, ingredients, movements, actor });
  return {
    id,
    countedAt,
    actor: actor.trim(),
    lines,
    origin: "local",
  };
}

export function recipeCostCents(recipe: Recipe, ingredients: Ingredient[]): number {
  const total = recipe.items.reduce((sum, item) => {
    const ingredient = ingredients.find((entry) => entry.id === item.ingredientId);
    if (!ingredient) {
      throw new Error(`Ingrédient introuvable pour la recette ${recipe.name}.`);
    }
    if (!Number.isInteger(item.quantityBaseUnits) || item.quantityBaseUnits < 0) {
      throw new Error(`Quantité invalide dans la recette ${recipe.name}.`);
    }
    assertXofAmount(ingredient.costPerUnitCents, "XOF", "Coût unitaire");
    return sum + item.quantityBaseUnits * ingredient.costPerUnitCents;
  }, 0);
  assertXofAmount(total, "XOF", "Coût de recette");
  return total;
}
