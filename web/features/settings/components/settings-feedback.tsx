import { AlertIcon, CheckIcon } from "@/shared/components/icons";

export function SettingsFeedback({
  error,
  feedback,
}: {
  error?: string;
  feedback?: string;
}) {
  if (!error && !feedback) {
    return null;
  }
  return (
    <div aria-live="polite">
      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Réglage non enregistré.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}
      {feedback ? (
        <p className="flex items-start gap-2 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text">
          <CheckIcon className="h-5 w-5" />
          {feedback}
        </p>
      ) : null}
    </div>
  );
}
