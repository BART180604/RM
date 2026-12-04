import type { Metadata } from "next";
import { ReservationForm } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Corriger la réservation",
};

export default async function ReservationEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReservationForm reservationId={id} />;
}
