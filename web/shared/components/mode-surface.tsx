"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Les espaces opérationnels partagent des surfaces discrètes et une hiérarchie
 * éditoriale. La carte garde sa composition propre.
 */
const atelierSections = [
  "/commandes",
  "/production",
  "/finances",
  "/stocks",
  "/livraisons",
  "/clients",
  "/reservations",
  "/equipe",
  "/rapports",
  "/parametres",
] as const;

export function isAtelierPath(pathname: string): boolean {
  return atelierSections.some(
    (section) => pathname === section || pathname.startsWith(`${section}/`),
  );
}

export function ModeSurface({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className={isAtelierPath(pathname) ? "mode-atelier" : undefined}>
      {/* Une entrée discrète par navigation : courte, une seule fois, sans concurrence avec le contenu. */}
      <div key={pathname} className="app-route-enter">
        {children}
      </div>
    </div>
  );
}
