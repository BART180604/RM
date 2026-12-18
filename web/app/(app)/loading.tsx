import { Skeleton } from "@/shared/components/ui/skeleton";

/** Squelette des écrans privés : aucune donnée métier n'est suggérée ici. */
export default function AppLoading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      role="status"
      aria-live="polite"
    >
      <Skeleton className="h-3 w-28 rounded-pill" />
      <Skeleton className="mt-4 h-10 w-2/3 rounded-[0.35rem]" delay={70} />
      <Skeleton className="mt-3 h-4 w-1/2 rounded-pill" delay={130} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Skeleton
            key={index}
            className="h-36 rounded-[0.35rem] border border-border"
            delay={(index % 3) * 80 + 180}
          />
        ))}
      </div>
      <span className="sr-only">Chargement de l&apos;écran…</span>
    </div>
  );
}
