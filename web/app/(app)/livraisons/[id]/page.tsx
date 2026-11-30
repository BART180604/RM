import type { Metadata } from "next";
import { DeliveryDetail } from "@/features/deliveries/components/delivery-detail";

export const metadata: Metadata = {
  title: "Détail de livraison",
};

export default async function DeliveryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeliveryDetail deliveryId={id} />;
}
