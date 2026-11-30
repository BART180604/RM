import type { Metadata } from "next";
import { CustomerForm } from "@/features/customers";

export const metadata: Metadata = {
  title: "Nouveau client",
};

export default function NewCustomerPage() {
  return <CustomerForm />;
}
