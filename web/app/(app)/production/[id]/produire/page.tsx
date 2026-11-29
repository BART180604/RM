import type { Metadata } from "next";
import { ProductionRecordingForm } from "@/features/production/components/production-recording-form";

export const metadata: Metadata = {
  title: "Quantités produites",
};

export default async function ProductionRecordingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductionRecordingForm id={id} />;
}
