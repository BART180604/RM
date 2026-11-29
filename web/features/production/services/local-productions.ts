import type { ProductionLocalState, ProductionPlanDraft, ProductionRecord } from "../types/production.types";

export const productionStateStorageKey = "restaumanager.production-state.v1";
export const productionStateUpdatedEvent = "restaumanager:production-state-updated";

export const emptyProductionState: ProductionLocalState = { plans: [], records: [] };

function isPlan(value: unknown): value is ProductionPlanDraft {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const plan = value as Partial<ProductionPlanDraft>;
  return (
    typeof plan.id === "string" &&
    typeof plan.idempotencyKey === "string" &&
    typeof plan.productId === "string" &&
    typeof plan.productName === "string" &&
    typeof plan.serviceDate === "string" &&
    (plan.serviceLabel === "Déjeuner" || plan.serviceLabel === "Dîner") &&
    typeof plan.suggestedQuantity === "number" &&
    typeof plan.targetQuantity === "number" &&
    plan.local === true
  );
}

function isRecord(value: unknown): value is ProductionRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Partial<ProductionRecord>;
  return (
    typeof record.id === "string" &&
    typeof record.idempotencyKey === "string" &&
    typeof record.planId === "string" &&
    typeof record.batch === "object" &&
    record.batch !== null &&
    Array.isArray(record.declarations)
  );
}

export function parseProductionState(raw: string | null): ProductionLocalState {
  if (!raw) {
    return emptyProductionState;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return emptyProductionState;
    }
    const state = parsed as Partial<ProductionLocalState>;
    return {
      plans: Array.isArray(state.plans) ? state.plans.filter(isPlan) : [],
      records: Array.isArray(state.records) ? state.records.filter(isRecord) : [],
    };
  } catch {
    return emptyProductionState;
  }
}

export function readProductionState(): ProductionLocalState {
  return parseProductionState(window.localStorage.getItem(productionStateStorageKey));
}

function writeProductionState(state: ProductionLocalState): void {
  window.localStorage.setItem(productionStateStorageKey, JSON.stringify(state));
  window.dispatchEvent(new Event(productionStateUpdatedEvent));
}

export function savePlanDraft(plan: ProductionPlanDraft): ProductionPlanDraft[] {
  const state = readProductionState();
  const plans = [plan, ...state.plans.filter((item) => item.id !== plan.id)].slice(0, 20);
  writeProductionState({ ...state, plans });
  return plans;
}

export function saveProductionRecord(record: ProductionRecord): ProductionRecord[] {
  const state = readProductionState();
  const records = [record, ...state.records.filter((item) => item.id !== record.id)].slice(0, 20);
  writeProductionState({ ...state, records });
  return records;
}
