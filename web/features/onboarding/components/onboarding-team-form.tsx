"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertIcon } from "@/shared/components/icons";
import { Button, StatusBadge, TextField } from "@/shared/components/ui";
import { useLocalOnboarding } from "../hooks/use-local-onboarding";
import { saveOnboarding } from "../services/local-onboarding";
import { hasErrors, nextStepHref, validateTeamInvite } from "../services/onboarding-rules";

export function OnboardingTeamForm() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    setEmail(onboarding.teamInviteEmail);
  }, [onboarding.teamInviteEmail]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const errors = validateTeamInvite(email);
    if (hasErrors(errors)) {
      setError(Object.values(errors)[0] ?? "Vérifiez l'adresse e-mail.");
      return;
    }
    saveOnboarding({ teamInviteEmail: email.trim() });
    router.push(nextStepHref(6));
  }

  function skip() {
    saveOnboarding({ teamInviteEmail: "" });
    router.push(nextStepHref(6));
  }

  const independent = onboarding.mode === "INDEPENDANT";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={independent ? "neutral" : "lavender"}>
          Mode {independent ? "indépendant" : "équipe"}
        </StatusBadge>
        <span className="text-xs text-ink-soft">Étape facultative</span>
      </div>

      <p className="text-sm text-ink-soft">
        {independent
          ? "Vous travaillez seul pour l'instant. Vous pouvez ignorer cette étape : aucun collaborateur n'est nécessaire pour continuer."
          : "Préparez l'adresse d'un collaborateur si vous le souhaitez. Vous pourrez gérer les rôles et les accès depuis l'écran Équipe."}
      </p>

      <TextField
        id="onboarding-team-email"
        label="Adresse e-mail du collaborateur (facultatif)"
        type="email"
        inputMode="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setError("");
        }}
        placeholder="collaborateur@exemple.fr"
        hint="L'adresse reste sur cet appareil. Aucune invitation n'est envoyée."
      />

      <p className="flex items-start gap-2 rounded-2xl bg-warning-surface/60 px-4 py-3 text-xs leading-5 text-warning-ink">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        L&apos;envoi d&apos;invitation, la création du compte et la validation du rôle demandent le
        version en ligne. Cette étape ne fait que préparer une note sur cet appareil.
      </p>

      {error ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-sm font-medium text-forest-text" role="status">
          {feedback}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="submit" size="lg" fullWidth>
          Enregistrer et continuer
        </Button>
        <Button type="button" size="lg" variant="secondary" fullWidth onClick={skip}>
          Ignorer cette étape
        </Button>
      </div>
      <p className="text-center text-xs text-ink-soft">
        <Link href="/onboarding/paiements" className="underline decoration-border underline-offset-4">
          Revenir aux paiements
        </Link>
      </p>
    </form>
  );
}
