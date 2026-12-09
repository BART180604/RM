"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, CustomersIcon, UserIcon } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui";
import { useLocalOnboarding } from "../../onboarding/hooks/use-local-onboarding";
import { saveOnboarding } from "../../onboarding/services/local-onboarding";

const options = [
  {
    value: "independant",
    title: "Je travaille seul",
    description: "Gestion, cuisine, caisse et livraison depuis un même espace.",
    Icon: UserIcon,
  },
  {
    value: "equipe",
    title: "Je travaille en équipe",
    description: "Préparation des rôles et des accès quand le besoin se présentera.",
    Icon: CustomersIcon,
  },
];

export function OnboardingModeForm() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [mode, setMode] = useState("independant");

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    setMode(onboarding.mode === "EQUIPE" ? "equipe" : "independant");
  }, [onboarding.mode]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        saveOnboarding({ mode: mode === "equipe" ? "EQUIPE" : "INDEPENDANT" });
        router.push("/onboarding/etablissement");
      }}
      className="space-y-5"
    >
      <fieldset>
        <legend className="text-sm font-semibold text-ink">Comment travaillez-vous ?</legend>
        <div className="mt-3 space-y-3">
          {options.map(({ value, title, description, Icon }) => (
            <label
              key={value}
              className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors duration-quick focus-within:outline focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${
                mode === value
                  ? "border-forest bg-sage-pale"
                  : "border-border bg-surface hover:bg-surface-muted"
              }`}
            >
              <input
                type="radio"
                name="mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <Icon className="mt-0.5 h-5 w-5 text-forest-text" />
              <span className="flex-1">
                <span className="block text-sm font-bold text-ink">{title}</span>
                <span className="mt-1 block text-xs leading-5 text-ink-soft">{description}</span>
              </span>
              {mode === value ? <CheckIcon className="h-5 w-5 text-forest-text" /> : null}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
        Ce choix est simple à modifier plus tard. Aucun collaborateur n’est obligatoire pour continuer.
      </p>

      <Button type="submit" size="lg" fullWidth>
        Continuer
      </Button>
    </form>
  );
}
