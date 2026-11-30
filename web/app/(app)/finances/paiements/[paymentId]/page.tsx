import type { Metadata } from "next";
import { PaymentDetail } from "@/features/payments/components/payment-detail";

export const metadata: Metadata = {
  title: "Détail du paiement",
  description: "Historique du paiement et corrections conservées.",
};

export default async function PaymentDetailPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  return <PaymentDetail paymentId={paymentId} />;
}
