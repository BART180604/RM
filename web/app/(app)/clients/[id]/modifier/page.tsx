import type { Metadata } from "next";
import { CustomerEdit } from "@/features/customers";

export const metadata: Metadata = {
  title: "Corriger la fiche client",
};

export default async function CustomerEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerEdit customerId={id} />;
}
