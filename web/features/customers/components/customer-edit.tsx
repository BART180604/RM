"use client";

import Link from "next/link";
import { useLocalCustomers } from "@/features/customers/hooks/use-local-customers";
import { demoCustomers } from "@/features/customers/services/demo-customers";
import { CustomerForm } from "./customer-form";
import { EmptyState } from "@/shared/components/ui";

export function CustomerEdit({ customerId }: { customerId: string }) {
  const localCustomers = useLocalCustomers();
  const customer = [...localCustomers, ...demoCustomers].find((item) => item.id === customerId);

  if (!customer) {
    return (
      <EmptyState
        title="Fiche introuvable"
        description="Cette fiche n'est pas disponible dans l'aperçu local."
        action={
          <Link
            href="/clients"
            className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour au répertoire
          </Link>
        }
      />
    );
  }

  return <CustomerForm customer={customer} />;
}
