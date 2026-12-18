"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { activateSession } from "../services/session-client";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
} from "@/shared/components/icons";

const MINIMUM_PASSWORD_LENGTH = 12;

export function ActivationForm({ token }: { token: string }) {
  const router = useRouter();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isPending, startTransition] = useTransition();

  const passwordError =
    touched && password.length === 0
      ? "Choisissez un mot de passe."
      : touched && password.length < MINIMUM_PASSWORD_LENGTH
        ? `Le mot de passe doit contenir au moins ${MINIMUM_PASSWORD_LENGTH} caractères.`
        : "";
  const confirmationError =
    touched && confirmation !== password
      ? "Les deux mots de passe ne correspondent pas."
      : "";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    setServerError("");
    if (
      password.length < MINIMUM_PASSWORD_LENGTH ||
      confirmation !== password
    ) {
      summaryRef.current?.focus();
      return;
    }

    setIsSending(true);
    void activateSession({ token, password }).then((result) => {
      setIsSending(false);
      if (!result.ok) {
        setServerError(result.message);
        return;
      }
      startTransition(() => {
        router.push("/tableau-de-bord");
        router.refresh();
      });
    });
  }

  const pending = isSending || isPending;
  const canSubmit =
    password.length >= MINIMUM_PASSWORD_LENGTH &&
    confirmation === password &&
    !pending;

  return (
    <form onSubmit={handleSubmit} noValidate className="login-card">
      {serverError ? (
        <div role="alert" className="login-error-summary">
          <p className="font-semibold">{serverError}</p>
        </div>
      ) : null}

      {passwordError || confirmationError ? (
        <div ref={summaryRef} role="alert" tabIndex={-1} className="login-error-summary">
          <p className="font-semibold">Vérifiez les champs signalés.</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="activation-password" className="sr-only">
          Nouveau mot de passe
        </label>
        <div className="login-field">
          <LockIcon className="login-field__icon" />
          <input
            id="activation-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder={`Mot de passe (${MINIMUM_PASSWORD_LENGTH} caractères minimum)`}
            value={password}
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? "activation-password-error" : undefined}
            onChange={(event) => setPassword(event.target.value)}
            onBlur={() => setTouched(true)}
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
        {passwordError ? (
          <p id="activation-password-error" className="login-field__error">
            {passwordError}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="activation-confirmation" className="sr-only">
          Confirmer le mot de passe
        </label>
        <div className="login-field">
          <LockIcon className="login-field__icon" />
          <input
            id="activation-confirmation"
            name="confirmation"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Confirmer le mot de passe"
            value={confirmation}
            aria-invalid={confirmationError ? true : undefined}
            aria-describedby={confirmationError ? "activation-confirmation-error" : undefined}
            onChange={(event) => setConfirmation(event.target.value)}
            onBlur={() => setTouched(true)}
            className="login-field__input"
          />
        </div>
        {confirmationError ? (
          <p id="activation-confirmation-error" className="login-field__error">
            {confirmationError}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        data-pending={pending}
        aria-busy={pending}
        className="login-submit motion-submit"
      >
        <span className="motion-submit__bar" aria-hidden="true" />
        <span className="motion-submit__label">
          {pending ? "Activation…" : "Activer mon accès"}
        </span>
        <ArrowRightIcon className="motion-submit__icon h-4 w-4" />
      </button>
    </form>
  );
}
