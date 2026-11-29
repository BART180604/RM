import type { ReactNode } from "react";
import { AppShell } from "@/shared/components/app-shell";
import { PlusIcon } from "@/shared/components/icons";
import { Button } from "@/shared/components/ui";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      primaryAction={
        <Button
          variant="terracotta"
          size="sm"
          disabled
          aria-label="Nouvelle commande"
          title="Disponible au lot commandes"
          className="rounded-pill px-4 shadow-float"
        >
          <PlusIcon className="h-5 w-5" />
          <span className="sr-only">Nouvelle commande</span>
        </Button>
      }
    >
      {children}
    </AppShell>
  );
}
