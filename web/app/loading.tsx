import { Skeleton } from "@/shared/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-4 px-4 py-12 sm:px-6"
      role="status"
      aria-live="polite"
    >
      <p className="eyebrow text-brand">On dresse la table…</p>
      <Skeleton className="h-9 w-3/4 rounded-[0.35rem]" />
      <Skeleton className="h-4 w-full rounded-pill" delay={80} />
      <Skeleton className="h-4 w-5/6 rounded-pill" delay={140} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-32 rounded-[0.35rem] border border-border" delay={200} />
        <Skeleton className="h-32 rounded-[0.35rem] border border-border" delay={260} />
      </div>
      <p className="text-sm text-ink-soft">L&apos;écran arrive. Rien n&apos;est envoyé pendant ce temps.</p>
    </div>
  );
}
