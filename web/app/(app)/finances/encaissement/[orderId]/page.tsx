import type { Metadata } from "next";
import { PaymentForm } from "@/features/payments/components/payment-form";

export const metadata: Metadata = {
  title: "Répartition du paiement",
  description: "Répartir un encaissement entre plusieurs moyens de paiement.",
};

export default async function EncaissementPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return <PaymentForm orderId={orderId} />;
}
