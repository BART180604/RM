import type { Metadata } from "next";
import { StockMovementForm } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Mouvement de stock",
};

export default function StockMovementPage() {
  return <StockMovementForm />;
}
