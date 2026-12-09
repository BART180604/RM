"use client";

import { useEffect } from "react";
import { clearCart } from "../services/local-cart";

/**
 * Vide le panier une seule fois après une commande récente.
 * Un ancien lien de suivi ne touche pas à un panier en cours.
 */
export function ClearCartAfterOrder({ slug, createdAt }: { slug: string; createdAt: string }) {
  useEffect(() => {
    const age = Date.now() - new Date(createdAt).getTime();
    if (age >= 0 && age < 5 * 60_000) {
      clearCart(slug);
    }
  }, [slug, createdAt]);

  return null;
}
