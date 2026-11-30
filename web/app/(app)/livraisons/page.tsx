import type { Metadata } from "next";
import { DeliveriesOverview } from "@/features/deliveries/components/deliveries-overview";

export const metadata: Metadata = {
  title: "Livraisons",
};

export default function DeliveriesPage() {
  return <DeliveriesOverview />;
}
