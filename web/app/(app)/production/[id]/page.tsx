import type { Metadata } from "next";
import { ProductionDetail } from "@/features/production/components/production-detail";

export const metadata: Metadata = {
  title: "Détail de préparation",
};

export default async function ProductionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductionDetail id={id} />;
}
