import type { Metadata } from "next";
import { CustomerDetail } from "@/features/customers";

export const metadata: Metadata = {
  title: "Fiche client",
};

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerDetail customerId={id} />;
}
