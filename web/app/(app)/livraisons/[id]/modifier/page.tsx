import type { Metadata } from "next";
import { DeliveryForm } from "@/features/deliveries/components/delivery-form";

export const metadata: Metadata = {
  title: "Modifier la livraison",
};

export default async function EditDeliveryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeliveryForm deliveryId={id} />;
}
