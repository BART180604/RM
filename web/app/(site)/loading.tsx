import { Skeleton } from "@/shared/components/ui/skeleton";

export default function SiteLoading() {
  return (
    <div className="min-h-screen bg-canvas px-6 py-16" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-3 w-24 rounded-pill" />
        <Skeleton className="h-14 w-2/3 rounded-2xl" delay={80} />
        <Skeleton className="h-4 w-1/2 rounded-pill" delay={140} />
        <div className="grid gap-4 pt-10 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton
              key={index}
              className="h-56 rounded-2xl border border-border"
              delay={index * 90 + 200}
            />
          ))}
        </div>
      </div>
      <span className="sr-only">Chargement du site du restaurant…</span>
    </div>
  );
}
