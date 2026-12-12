"use client";

export function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center rounded-pill border border-ink bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-inset"
    >
      {label}
    </button>
  );
}
