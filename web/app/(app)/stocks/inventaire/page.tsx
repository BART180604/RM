import type { Metadata } from "next";
import { InventoryCountForm } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Comptage de stock",
};

export default function InventoryCountPage() {
  return <InventoryCountForm />;
}
