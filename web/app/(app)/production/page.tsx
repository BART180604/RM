import type { Metadata } from "next";
import { ProductionOverview } from "@/features/production/components/production-overview";

export const metadata: Metadata = {
  title: "Production",
};

export default function ProductionPage() {
  return <ProductionOverview />;
}
