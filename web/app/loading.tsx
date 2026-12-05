export default function Loading() {
  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-4 px-4 py-12 sm:px-6"
      role="status"
      aria-live="polite"
    >
      <p className="eyebrow text-brand">On dresse la table…</p>
      <div className="h-9 w-3/4 animate-pulse rounded-[0.35rem] bg-surface-muted motion-reduce:animate-none" />
      <div className="h-4 w-full animate-pulse rounded-pill bg-surface-muted motion-reduce:animate-none" />
      <div className="h-4 w-5/6 animate-pulse rounded-pill bg-surface-muted motion-reduce:animate-none" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="h-32 animate-pulse rounded-[0.35rem] border border-border bg-surface motion-reduce:animate-none" />
        <div className="h-32 animate-pulse rounded-[0.35rem] border border-border bg-surface motion-reduce:animate-none" />
      </div>
      <p className="text-sm text-ink-soft">L&apos;écran arrive. Rien n&apos;est envoyé pendant ce temps.</p>
    </div>
  );
}
