import Link from "next/link";

type ConsentFieldProps = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Finalité affichée, par exemple « enregistrer cette fiche client sur cet appareil ». */
  purpose: string;
  error?: string;
};

export function ConsentField({ id, checked, onChange, purpose, error }: ConsentFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div
      className={`border-l-2 px-4 py-3 ${
        error ? "border-danger bg-danger-surface" : "border-border bg-inset/60"
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-forest)]"
        />
        <label htmlFor={id} className="text-sm leading-6 text-ink">
          J&apos;accepte que ces informations soient utilisées pour {purpose}. Elles restent sur
          cet appareil et peuvent être exportées ou effacées à tout moment.
        </label>
      </div>
      <p className="mt-2 pl-8 text-xs leading-5 text-ink-soft">
        <Link
          href="/confidentialite"
          className="font-semibold text-forest-text underline decoration-brand underline-offset-4 hover:text-brand"
        >
          Politique de confidentialité
        </Link>
        {" · "}
        <Link
          href="/cookies"
          className="font-semibold text-forest-text underline decoration-brand underline-offset-4 hover:text-brand"
        >
          Stockage local
        </Link>
        {" · "}Suppression dans Paramètres › Données personnelles.
      </p>
      {error ? (
        <p id={errorId} role="alert" className="mt-2 pl-8 text-xs font-semibold text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
