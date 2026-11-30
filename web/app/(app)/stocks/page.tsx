import type { Metadata } from "next";
import { InventoryOverview } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Stocks",
};

export default function StocksPage() {
  return <InventoryOverview />;
}
