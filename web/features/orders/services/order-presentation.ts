import { demoMenuItems } from "@/features/catalog/services/catalog.service";
import type { OrderChannel, OrderDraft, OrderLine, OrderStatuses } from "../types/order-draft";

export type OrderPeriod = "all" | "today" | "7-days" | "30-days";
export type PreparationFilter = "all" | OrderStatuses["preparationState"];

export type OrderPhoto = {
  key: string;
  name: string;
  imagePath: string;
};

const demoImagePaths = new Map(
  demoMenuItems.map((item) => [
    item.id,
    [...new Set([item.imagePath, ...(item.galleryImagePaths ?? [])].map((path) => path.trim()).filter(Boolean))],
  ]),
);

function uniqueLines(lines: OrderLine[]): OrderLine[] {
  const seen = new Set<string>();
  return lines.filter((line) => {
    if (seen.has(line.itemId)) return false;
    seen.add(line.itemId);
    return true;
  });
}

function imagePathsFor(line: OrderLine): string[] {
  const snapshot = line.imagePathsSnapshot?.map((path) => path.trim()).filter(Boolean);
  return snapshot?.length ? snapshot : (demoImagePaths.get(line.itemId) ?? []);
}

export function getOrderCoverPhotos(lines: OrderLine[]): OrderPhoto[] {
  return uniqueLines(lines).map((line) => ({
    key: line.itemId,
    name: line.nameSnapshot,
    imagePath: imagePathsFor(line)[0] ?? "",
  }));
}

export function getOrderGalleryPhotos(lines: OrderLine[]): OrderPhoto[] {
  const distinctLines = uniqueLines(lines);
  if (distinctLines.length === 1) {
    const line = distinctLines[0];
    if (!line) return [];
    const paths = imagePathsFor(line);
    return paths.length > 0
      ? paths.map((imagePath, index) => ({
          key: `${line.itemId}-${index}`,
          name: line.nameSnapshot,
          imagePath,
        }))
      : [{ key: line.itemId, name: line.nameSnapshot, imagePath: "" }];
  }

  return distinctLines.map((line) => ({
    key: line.itemId,
    name: line.nameSnapshot,
    imagePath: imagePathsFor(line)[0] ?? "",
  }));
}

function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Porto-Novo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: "year" | "month" | "day") => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isWithinPeriod(createdAt: string, period: OrderPeriod, now: Date): boolean {
  if (period === "all") return true;
  const created = new Date(createdAt);
  if (!Number.isFinite(created.getTime()) || created.getTime() > now.getTime()) return false;
  if (period === "today") return dateKey(created) === dateKey(now);

  const days = period === "7-days" ? 7 : 30;
  return now.getTime() - created.getTime() <= days * 24 * 60 * 60 * 1000;
}

export function filterOrders(
  orders: OrderDraft[],
  {
    search,
    channel,
    preparation,
    period,
    now = new Date(),
  }: {
    search: string;
    channel: "all" | OrderChannel;
    preparation: PreparationFilter;
    period: OrderPeriod;
    now?: Date;
  },
): OrderDraft[] {
  const term = search.trim().toLocaleLowerCase("fr-FR");

  return orders.filter((order) => {
    const matchesSearch =
      term.length === 0 ||
      order.id.toLocaleLowerCase("fr-FR").includes(term) ||
      order.customerLabel.toLocaleLowerCase("fr-FR").includes(term);
    const matchesChannel = channel === "all" || order.channel === channel;
    const matchesPreparation = preparation === "all" || order.statuses.preparationState === preparation;
    return matchesSearch && matchesChannel && matchesPreparation && isWithinPeriod(order.createdAt, period, now);
  });
}
