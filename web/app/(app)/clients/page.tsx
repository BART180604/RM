import type { Metadata } from "next";
import { CustomersOverview } from "@/features/customers";

export const metadata: Metadata = {
  title: "Répertoire clients",
};

export default function CustomersPage() {
  return <CustomersOverview />;
}
