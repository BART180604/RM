import type { CSSProperties } from "react";

/**
 * Squelette de chargement. Purement décoratif : le conteneur qui l'utilise
 * porte `role="status"` et le texte d'attente pour les lecteurs d'écran.
 */
export function Skeleton({
  className = "",
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className={`motion-skeleton ${className}`}
      style={
        delay > 0
          ? ({ "--skeleton-delay": `${delay}ms` } as CSSProperties)
          : undefined
      }
    />
  );
}
