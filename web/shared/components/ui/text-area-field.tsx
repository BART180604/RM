import type { TextareaHTMLAttributes } from "react";

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function TextAreaField({
  id,
  label,
  hint,
  error,
  className = "",
  ...props
}: TextAreaFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`min-h-24 w-full rounded-[0.4rem] border-[1.5px] bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-soft/70 transition-[border-color,box-shadow] duration-quick focus:border-brand focus:shadow-[3px_3px_0_var(--sun-soft)] focus:outline-none ${
          error ? "border-danger" : "border-ink/25"
        } ${className}`}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs leading-5 text-ink-soft">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
