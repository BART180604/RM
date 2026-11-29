import type { OrderDraft } from "../types/order-draft";

export const draftsStorageKey = "restaumanager.order-drafts.v1";
export const draftsUpdatedEvent = "restaumanager:order-drafts-updated";

function isOrderDraft(value: unknown): value is OrderDraft {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const draft = value as Partial<OrderDraft>;
  return (
    typeof draft.id === "string" &&
    typeof draft.idempotencyKey === "string" &&
    typeof draft.customerLabel === "string" &&
    Array.isArray(draft.lines) &&
    typeof draft.statuses === "object" &&
    draft.statuses !== null &&
    draft.currency === "XOF"
  );
}

export function parseDrafts(raw: string | null): OrderDraft[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isOrderDraft) : [];
  } catch {
    return [];
  }
}

export function readDrafts(): OrderDraft[] {
  return parseDrafts(window.localStorage.getItem(draftsStorageKey));
}

export function saveDraft(draft: OrderDraft): OrderDraft[] {
  const drafts = [draft, ...readDrafts().filter((item) => item.id !== draft.id)].slice(0, 20);
  window.localStorage.setItem(draftsStorageKey, JSON.stringify(drafts));
  window.dispatchEvent(new Event(draftsUpdatedEvent));
  return drafts;
}

export function findDraft(id: string): OrderDraft | undefined {
  return readDrafts().find((draft) => draft.id === id);
}
