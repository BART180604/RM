"use client";

/**
 * Cœur liquide pour les « coups de cœur » de la carte. L'état reste porté par
 * le parent (stockage local) : ce composant n'enregistre rien lui-même.
 */
export function LiquidHeart({
  active,
  onToggle,
  label,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      className={`motion-heart ${active ? "is-active" : ""}`}
    >
      <span className="motion-heart__wave" aria-hidden="true" />
      <svg viewBox="0 0 24 24" className="motion-heart__svg" aria-hidden="true">
        <path
          className="motion-heart__fill"
          d="M12 21s-7.5-4.6-9.3-9.2C1.3 8.4 3.4 5 6.9 5c2 0 3.7 1.1 5.1 3 1.4-1.9 3.1-3 5.1-3 3.5 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21Z"
        />
        <path
          className="motion-heart__outline"
          d="M12 21s-7.5-4.6-9.3-9.2C1.3 8.4 3.4 5 6.9 5c2 0 3.7 1.1 5.1 3 1.4-1.9 3.1-3 5.1-3 3.5 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21Z"
        />
      </svg>
    </button>
  );
}
