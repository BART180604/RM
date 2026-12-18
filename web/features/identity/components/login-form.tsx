"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { safeRedirectPath } from "../services/redirect-rules";
import { loginSession } from "../services/session-client";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "@/shared/components/icons";

type LoginValues = {
  email: string;
  password: string;
};

type FieldErrors = Partial<Record<keyof LoginValues, string>>;

function validate(values: LoginValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.email.trim()) {
    errors.email = "Saisissez votre adresse e-mail.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Saisissez une adresse e-mail valide.";
  }

  if (!values.password) {
    errors.password = "Saisissez votre mot de passe.";
  } else if (values.password.length < 8) {
    errors.password = "Le mot de passe doit contenir au moins 8 caractères.";
  }

  return errors;
}

export function LoginForm({ nextPath }: { nextPath?: string | null }) {
  const router = useRouter();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<LoginValues>({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [serverError, setServerError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (submitted && Object.keys(errors).length > 0) {
      summaryRef.current?.focus();
    }
  }, [submitted, errors]);

  function updateField(field: keyof LoginValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function validateOnBlur(field: keyof LoginValues) {
    const nextErrors = validate(values);
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitted(true);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSending(true);
    const result = await loginSession({
      email: values.email.trim(),
      password: values.password,
    });
    setIsSending(false);

    if (!result.ok) {
      setServerError(result.message);
      return;
    }
    startTransition(() => {
      router.push(safeRedirectPath(nextPath));
      router.refresh();
    });
  }

  const hasErrors = Object.keys(errors).length > 0;
  const pending = isSending || isPending;
  const canSubmit =
    values.email.trim().length > 0 && values.password.length > 0 && !pending;

  return (
    <form onSubmit={handleSubmit} noValidate className="login-card">
      {serverError ? (
        <div role="alert" className="login-error-summary">
          <p className="font-semibold">{serverError}</p>
        </div>
      ) : null}

      {hasErrors ? (
        <div ref={summaryRef} role="alert" tabIndex={-1} className="login-error-summary">
          <p className="font-semibold">Vérifiez les champs signalés.</p>
          <ul>
            {errors.email ? (
              <li>
                <a href="#login-email">{errors.email}</a>
              </li>
            ) : null}
            {errors.password ? (
              <li>
                <a href="#login-password">{errors.password}</a>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <div>
        <label htmlFor="login-email" className="sr-only">
          Adresse e-mail
        </label>
        <div className="login-field">
          <MailIcon className="login-field__icon" />
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Adresse e-mail"
            value={values.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            onChange={(event) => updateField("email", event.target.value)}
            onBlur={() => validateOnBlur("email")}
            className="login-field__input"
          />
        </div>
        {errors.email ? (
          <p id="login-email-error" className="login-field__error">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="login-password" className="sr-only">
          Mot de passe
        </label>
        <div className="login-field">
          <LockIcon className="login-field__icon" />
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Mot de passe"
            value={values.password}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            onChange={(event) => updateField("password", event.target.value)}
            onBlur={() => validateOnBlur("password")}
            className="login-field__input login-field__input--action"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="login-field__toggle"
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
        </div>
        {errors.password ? (
          <p id="login-password-error" className="login-field__error">
            {errors.password}
          </p>
        ) : null}
      </div>

      <div className="login-row">
        <button
          type="button"
          onClick={() => setRecoveryOpen((value) => !value)}
          aria-expanded={recoveryOpen}
          aria-controls="login-recovery"
          className="login-link"
        >
          Mot de passe oublié&nbsp;?
        </button>
      </div>

      {recoveryOpen ? (
        <p id="login-recovery" role="status" className="login-recovery">
          La récupération en ligne n&apos;est pas encore ouverte. Contactez la maison pour
          retrouver votre accès.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!canSubmit}
        data-pending={pending}
        aria-busy={pending}
        className="login-submit motion-submit"
      >
        <span className="motion-submit__bar" aria-hidden="true" />
        <span className="motion-submit__label">{pending ? "Connexion…" : "Se connecter"}</span>
        <ArrowRightIcon className="motion-submit__icon h-4 w-4" />
      </button>
    </form>
  );
}
