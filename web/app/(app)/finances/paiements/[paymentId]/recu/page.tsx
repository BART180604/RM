import type { Metadata } from "next";
import { PaymentReceipt } from "@/features/payments/components/payment-receipt";

export const metadata: Metadata = {
  title: "Reçu de paiement",
  description: "Reçu imprimable d'un paiement local.",
};

export default async function PaymentReceiptPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  return <PaymentReceipt paymentId={paymentId} />;
}
