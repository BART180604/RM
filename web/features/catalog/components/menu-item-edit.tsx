"use client";

import Link from "next/link";
import { useLocalMenu } from "../hooks/use-local-menu";
import { MenuItemForm } from "./menu-item-form";
import { EmptyState } from "@/shared/components/ui";

export function MenuItemEdit({ itemId }: { itemId: string }) {
  const menu = useLocalMenu();
  const item = menu.allItems.find((entry) => entry.id === itemId);

  if (!item) {
    return (
      <EmptyState
        title="Plat introuvable"
        description="Ce plat n'est pas disponible sur cet appareil."
        action={
          <Link
            href="/menu"
            className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour à la carte
          </Link>
        }
      />
    );
  }

  return <MenuItemForm item={item} />;
}
