import { AlertIcon } from "../icons";

export function DemoNote({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full bg-surface-muted px-3 py-1 text-[0.68rem] font-semibold text-ink-soft ${className}`}
    >
      <AlertIcon className="mr-1.5 h-3.5 w-3.5" />
      Exemple
    </span>
  );
}
