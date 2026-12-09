"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EyeIcon, EyeOffIcon } from "../../../shared/components/icons";
import { Button, TextField } from "../../../shared/components/ui";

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

export function LoginForm() {
  const router = useRouter();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<LoginValues>({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitted(true);

    if (Object.keys(nextErrors).length === 0) {
      router.push("/onboarding");
    }
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {hasErrors ? (
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          aria-labelledby="login-error-title"
          className="rounded-2xl border border-danger bg-danger-surface px-4 py-3"
        >
          <h2 id="login-error-title" className="text-sm font-bold text-danger-ink">
            Corrigez les champs ci-dessous
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-danger-ink">
            {errors.email ? <li><a href="#login-email">{errors.email}</a></li> : null}
            {errors.password ? <li><a href="#login-password">{errors.password}</a></li> : null}
          </ul>
        </div>
      ) : null}

      <TextField
        id="login-email"
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.fr"
        value={values.email}
        error={errors.email}
        onChange={(event) => updateField("email", event.target.value)}
        onBlur={() => validateOnBlur("email")}
      />

      <TextField
        id="login-password"
        label="Mot de passe"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Au moins 8 caractères"
        value={values.password}
        error={errors.password}
        onChange={(event) => updateField("password", event.target.value)}
        onBlur={() => validateOnBlur("password")}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-surface-muted hover:text-forest-text"
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
        }
      />

      <div className="flex items-center justify-end">
        <Link href="#recuperation" className="text-sm font-semibold text-forest-text underline decoration-sage underline-offset-4">
          Mot de passe oublié ?
        </Link>
      </div>

      <Button type="submit" size="lg" fullWidth>
        Se connecter
      </Button>

      <p id="recuperation" className="rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
        Aucun compte n&apos;est vérifié à cette étape et vos identifiants ne sont pas transmis.
        La récupération du mot de passe n&apos;est pas disponible.
      </p>
    </form>
  );
}
