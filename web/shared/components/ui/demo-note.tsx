import { AlertIcon } from "../icons";

export function DemoNote({ className = "" }: { className?: string }) {
  return (
    <div
      className={`inline-flex min-h-8 items-center gap-2 rounded-pill border border-lavender bg-lavender-pale px-3 py-1 text-xs font-semibold text-lavender-ink ${className}`}
    >
      <AlertIcon className="h-4 w-4" />
      Données fictives de démonstration
    </div>
  );
}
