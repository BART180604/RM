import { demoMenuItems } from "./demo-menu";
import type { CatalogItem } from "../types/catalog.types";

export { demoMenuCategories, demoMenuItems } from "./demo-menu";

export const demoCatalog: CatalogItem[] = demoMenuItems;

export function findCatalogItem(id: string): CatalogItem | undefined {
  return demoMenuItems.find((item) => item.id === id);
}
