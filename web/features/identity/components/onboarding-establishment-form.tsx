"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TextField } from "../../../shared/components/ui";
import { Button } from "../../../shared/components/ui";
import { useLocalOnboarding } from "../../onboarding/hooks/use-local-onboarding";
import { saveOnboarding } from "../../onboarding/services/local-onboarding";
import { hasErrors, validateRestaurant } from "../../onboarding/services/onboarding-rules";
import type { OnboardingRestaurant } from "../../onboarding/types/onboarding.types";

const fieldClass =
  "min-h-12 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink transition-colors duration-quick focus:border-brand";

export function OnboardingEstablishmentForm() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [restaurant, setRestaurant] = useState<OnboardingRestaurant>(onboarding.restaurant);
  const [errors, setErrors] = useState<Partial<Record<"name" | "phone" | "city" | "address", string>>>(
    {},
  );

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    setRestaurant(onboarding.restaurant);
  }, [onboarding.restaurant]);

  function update(field: keyof OnboardingRestaurant, value: string) {
    setRestaurant((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const state = { ...onboarding, restaurant };
    const nextErrors = validateRestaurant(state);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }
    saveOnboarding({ restaurant });
    router.push("/onboarding/activite");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <TextField
        id="etablissement-nom"
        label="Nom du restaurant"
        name="nom"
        placeholder="Ex. Nom du restaurant"
        value={restaurant.name}
        onChange={(event) => update("name", event.target.value)}
        error={errors.name}
        required
      />

      <div>
        <label htmlFor="etablissement-activite" className="mb-2 block text-sm font-semibold text-ink">
          Type d’activité
        </label>
        <select
          id="etablissement-activite"
          name="activite"
          className={fieldClass}
          value={restaurant.activity}
          onChange={(event) => update("activity", event.target.value)}
        >
          <option value="restauration">Restauration sur place et à emporter</option>
          <option value="livraison">Repas préparés et livraison</option>
          <option value="traiteur">Traiteur et commandes spéciales</option>
        </select>
      </div>

      <TextField
        id="etablissement-telephone"
        label="Téléphone"
        name="telephone"
        type="tel"
        inputMode="tel"
        placeholder="+229 00 00 00 00"
        value={restaurant.phone}
        onChange={(event) => update("phone", event.target.value)}
        error={errors.phone}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="etablissement-ville"
          label="Ville"
          name="ville"
          placeholder="Cotonou"
          value={restaurant.city}
          onChange={(event) => update("city", event.target.value)}
          error={errors.city}
          required
        />
        <TextField
          id="etablissement-adresse"
          label="Adresse ou repère"
          name="adresse"
          placeholder="Quartier, rue, repère connu"
          value={restaurant.address}
          onChange={(event) => update("address", event.target.value)}
          error={errors.address}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="etablissement-devise" className="mb-2 block text-sm font-semibold text-ink">
            Devise
          </label>
          <select id="etablissement-devise" name="devise" className={fieldClass} defaultValue="XOF">
            <option value="XOF">XOF — franc CFA, sans décimale</option>
          </select>
          <p className="mt-1 text-xs text-ink-soft">Modifiable plus tard dans les paramètres.</p>
        </div>
        <div>
          <label htmlFor="etablissement-fuseau" className="mb-2 block text-sm font-semibold text-ink">
            Fuseau horaire
          </label>
          <select
            id="etablissement-fuseau"
            name="fuseau"
            className={fieldClass}
            defaultValue="Africa/Porto-Novo"
          >
            <option value="Africa/Porto-Novo">Africa/Porto-Novo</option>
          </select>
          <p className="mt-1 text-xs text-ink-soft">Modifiable plus tard dans les paramètres.</p>
        </div>
      </div>

      <p className="rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
        Configuration progressive : l’essentiel suffit pour commencer. Les détails pourront être complétés ensuite.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="submit" size="lg" fullWidth>
          Continuer
        </Button>
        <Link
          href="/onboarding"
          className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border px-5 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted"
        >
          Retour
        </Link>
      </div>
    </form>
  );
}
