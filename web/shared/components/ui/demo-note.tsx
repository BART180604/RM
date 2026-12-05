import { AlertIcon } from "../icons";

export function DemoNote({ className = "" }: { className?: string }) {
  return (
    <span
      className={`stamp inline-flex min-h-8 items-center gap-2 border-ink bg-sun-soft px-3 py-1.5 text-[0.68rem] text-forest-strong ${className}`}
    >
      <AlertIcon className="h-3.5 w-3.5" />
      Démo · exemples
    </span>
  );
}
