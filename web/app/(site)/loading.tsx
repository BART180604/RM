export default function SiteLoading() {
  return (
    <div className="min-h-screen bg-canvas px-6 py-16" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-3 w-24 animate-pulse rounded-pill bg-surface-secondary motion-reduce:animate-none" />
        <div className="h-14 w-2/3 animate-pulse rounded-2xl bg-surface-secondary motion-reduce:animate-none" />
        <div className="h-4 w-1/2 animate-pulse rounded-pill bg-surface-secondary motion-reduce:animate-none" />
        <div className="grid gap-4 pt-10 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-56 animate-pulse rounded-2xl border border-border bg-surface motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>
      <span className="sr-only">Chargement du site du restaurant…</span>
    </div>
  );
}
