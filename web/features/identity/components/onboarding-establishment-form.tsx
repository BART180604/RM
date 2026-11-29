"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { TextField } from "../../../shared/components/ui";
import { Button } from "../../../shared/components/ui";

const fieldClass =
  "min-h-12 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink transition-colors duration-150 focus:border-forest focus:outline-none";

export function OnboardingEstablishmentForm() {
  const router = useRouter();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        router.push("/tableau-de-bord");
      }}
      className="space-y-5"
    >
      <TextField
        id="etablissement-nom"
        label="Nom du restaurant"
        name="nom"
        placeholder="Ex. Nom du restaurant"
        required
      />

      <div>
        <label htmlFor="etablissement-activite" className="mb-2 block text-sm font-semibold text-ink">
          Type d’activité
        </label>
        <select id="etablissement-activite" name="activite" className={fieldClass} defaultValue="restauration">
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
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="etablissement-ville"
          label="Ville"
          name="ville"
          placeholder="Cotonou"
          required
        />
        <TextField
          id="etablissement-adresse"
          label="Adresse ou repère"
          name="adresse"
          placeholder="Quartier, rue, repère connu"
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
          Accéder à l’accueil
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
