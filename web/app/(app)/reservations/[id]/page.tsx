import type { Metadata } from "next";
import { ReservationDetail } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Détail de la réservation",
};

export default async function ReservationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReservationDetail reservationId={id} />;
}
