import type {
  InventoryState,
  InventoryCount,
  Recipe,
  StockMovement,
} from "../types/inventory.types";

export const inventoryStorageKey = "restaumanager.inventory-records.v1";
export const inventoryUpdatedEvent = "restaumanager:inventory-records-updated";

export const emptyInventoryState: InventoryState = {
  ingredients: [],
  movements: [],
  counts: [],
  recipes: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseInventory(raw: string | null): InventoryState {
  if (!raw) {
    return emptyInventoryState;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return emptyInventoryState;
    }
    return {
      ingredients: Array.isArray(parsed.ingredients) ? (parsed.ingredients as InventoryState["ingredients"]) : [],
      movements: Array.isArray(parsed.movements) ? (parsed.movements as StockMovement[]) : [],
      counts: Array.isArray(parsed.counts) ? (parsed.counts as InventoryCount[]) : [],
      recipes: Array.isArray(parsed.recipes) ? (parsed.recipes as Recipe[]) : [],
    };
  } catch {
    return emptyInventoryState;
  }
}

export function readInventory(): InventoryState {
  return parseInventory(window.localStorage.getItem(inventoryStorageKey));
}

export function appendMovement(movement: StockMovement): InventoryState {
  const state = readInventory();
  const next: InventoryState = {
    ...state,
    movements: [movement, ...state.movements.filter((item) => item.id !== movement.id)].slice(0, 200),
  };
  window.localStorage.setItem(inventoryStorageKey, JSON.stringify(next));
  window.dispatchEvent(new Event(inventoryUpdatedEvent));
  return next;
}

export function appendCount(count: InventoryCount): InventoryState {
  const state = readInventory();
  const next: InventoryState = {
    ...state,
    counts: [count, ...state.counts.filter((item) => item.id !== count.id)].slice(0, 60),
  };
  window.localStorage.setItem(inventoryStorageKey, JSON.stringify(next));
  window.dispatchEvent(new Event(inventoryUpdatedEvent));
  return next;
}
