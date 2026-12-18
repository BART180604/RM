"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  HomeIcon,
  LockIcon,
  MailIcon,
} from "@/shared/components/icons";
import { registerSession } from "../services/session-client";
import {
  validateSignup,
  type SignupErrors,
  type SignupValues,
} from "../services/signup-rules";

const initialValues: SignupValues = {
  restaurantName: "",
  email: "",
  password: "",
  confirmation: "",
  consent: false,
};

export function SignupForm() {
  const router = useRouter();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<SignupValues>(initialValues);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (submitted && Object.keys(errors).length > 0) {
      summaryRef.current?.focus();
    }
  }, [submitted, errors]);

  function update<K extends keyof SignupValues>(field: K, value: SignupValues[K]): void {
    setValues((current) => ({ ...current, [field]: value }));
    setServerError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setServerError("");
    const nextErrors = validateSignup(values);
    setErrors(nextErrors);
    setSubmitted(true);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSending(true);
    const result = await registerSession({
      restaurantName: values.restaurantName.trim(),
      email: values.email.trim(),
      password: values.password,
    });
    setIsSending(false);

    if (!result.ok) {
      setServerError(result.message);
      return;
    }
    startTransition(() => {
      router.push("/onboarding");
      router.refresh();
    });
  }

  const hasErrors = Object.keys(errors).length > 0;
  const pending = isSending || isPending;
  const canSubmit =
    !pending &&
    values.restaurantName.trim().length > 0 &&
    values.email.trim().length > 0 &&
    values.password.length > 0 &&
    values.confirmation.length > 0 &&
    values.consent;

  return (
    <form onSubmit={handleSubmit} noValidate className="login-card">
      {hasErrors ? (
        <div ref={summaryRef} role="alert" tabIndex={-1} className="login-error-summary">
          <p className="font-semibold">Vérifiez les champs signalés.</p>
          <ul>
            {(Object.entries(errors) as [keyof SignupValues, string][]).map(([field, message]) => (
              <li key={field}>
                <a href={`#signup-${field}`}>{message}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {serverError ? (
        <div role="alert" className="login-error-summary">
          <p className="font-semibold">{serverError}</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="signup-restaurantName" className="sr-only">
          Nom du restaurant
        </label>
        <div className="login-field">
          <HomeIcon className="login-field__icon" />
          <input
            id="signup-restaurantName"
            type="text"
            autoComplete="organization"
            placeholder="Nom du restaurant"
            value={values.restaurantName}
            aria-invalid={errors.restaurantName ? true : undefined}
            onChange={(event) => update("restaurantName", event.target.value)}
            className="login-field__input"
          />
        </div>
        {errors.restaurantName ? (
          <p className="login-field__error">{errors.restaurantName}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="signup-email" className="sr-only">
          Adresse e-mail
        </label>
        <div className="login-field">
          <MailIcon className="login-field__icon" />
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="Adresse e-mail"
            value={values.email}
            aria-invalid={errors.email ? true : undefined}
            onChange={(event) => update("email", event.target.value)}
            className="login-field__input"
          />
        </div>
        {errors.email ? <p className="login-field__error">{errors.email}</p> : null}
      </div>

      <div>
        <label htmlFor="signup-password" className="sr-only">
          Mot de passe
        </label>
        <div className="login-field">
          <LockIcon className="login-field__icon" />
          <input
            id="signup-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Mot de passe (12 caractères minimum)"
            value={values.password}
            aria-invalid={errors.password ? true : undefined}
            onChange={(event) => update("password", event.target.value)}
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
        {errors.password ? <p className="login-field__error">{errors.password}</p> : null}
      </div>

      <div>
        <label htmlFor="signup-confirmation" className="sr-only">
          Confirmer le mot de passe
        </label>
        <div className="login-field">
          <LockIcon className="login-field__icon" />
          <input
            id="signup-confirmation"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Confirmer le mot de passe"
            value={values.confirmation}
            aria-invalid={errors.confirmation ? true : undefined}
            onChange={(event) => update("confirmation", event.target.value)}
            className="login-field__input"
          />
        </div>
        {errors.confirmation ? (
          <p className="login-field__error">{errors.confirmation}</p>
        ) : null}
      </div>

      <div className="login-consent">
        <input
          id="signup-consent"
          type="checkbox"
          checked={values.consent}
          onChange={(event) => update("consent", event.target.checked)}
          className="login-consent__box"
        />
        <div>
          <label htmlFor="signup-consent" className="login-consent__label">
            J&apos;accepte que mes informations servent à ouvrir mon espace.
          </label>
          <p className="login-consent__links">
            <Link href="/conditions-generales">Conditions générales</Link>
            <span aria-hidden="true">·</span>
            <Link href="/confidentialite">Confidentialité</Link>
          </p>
          {errors.consent ? <p className="login-field__error">{errors.consent}</p> : null}
        </div>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        data-pending={pending}
        aria-busy={pending}
        className="login-submit motion-submit"
      >
        <span className="motion-submit__bar" aria-hidden="true" />
        <span className="motion-submit__label">{pending ? "Création…" : "Créer mon espace"}</span>
        <ArrowRightIcon className="motion-submit__icon h-4 w-4" />
      </button>
    </form>
  );
}
