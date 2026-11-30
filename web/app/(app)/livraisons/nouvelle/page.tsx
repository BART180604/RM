import type { Metadata } from "next";
import { DeliveryForm } from "@/features/deliveries/components/delivery-form";

export const metadata: Metadata = {
  title: "Nouvelle livraison",
};

export default function NewDeliveryPage() {
  return <DeliveryForm />;
}
