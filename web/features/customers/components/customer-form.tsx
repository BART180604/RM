"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocalCustomers } from "@/features/customers/hooks/use-local-customers";
import { createCustomer, updateCustomer } from "@/features/customers/services/customer-rules";
import { saveCustomer } from "@/features/customers/services/local-customers";
import type { Customer, CustomerDraftInput } from "@/features/customers/types/customers.types";
import { AlertIcon } from "@/shared/components/icons";
import {
  ConsentField,
  LedgerSection,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

const emptyDraft: CustomerDraftInput = {
  name: "",
  phone: "",
  email: "",
  city: "",
  addressLine: "",
  landmark: "",
  notes: "",
  preferences: "",
};

function draftFromCustomer(customer: Customer): CustomerDraftInput {
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    city: customer.city,
    addressLine: customer.addresses[0]?.line ?? "",
    landmark: customer.addresses[0]?.landmark ?? "",
    notes: customer.notes,
    preferences: customer.preferences.join(", "),
  };
}

export function CustomerForm({ customer }: { customer?: Customer }) {
  const router = useRouter();
  const localCustomers = useLocalCustomers();
  const [draft, setDraft] = useState<CustomerDraftInput>(
    customer ? draftFromCustomer(customer) : emptyDraft,
  );
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");

  function update(field: keyof CustomerDraftInput, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!consent) {
      setConsentError("Cochez cette case pour enregistrer la fiche.");
      return;
    }
    setConsentError("");
    try {
      const saved = customer
        ? updateCustomer(customer, draft, [...localCustomers])
        : createCustomer(draft, {
            id: localId("CLI-LOCAL"),
            createdAt: new Date().toISOString(),
            existing: [...localCustomers],
          });
      saveCustomer(saved);
      router.push(`/clients/${saved.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La fiche n'a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Fiche client · CUST-03</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            {customer ? "Corriger la fiche" : "Ouvrir une fiche client"}
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Le strict nécessaire : un nom, un téléphone, une ville. Les adresses et les habitudes
            viennent ensuite, seulement si elles servent au service.
          </p>
        </div>
        <Link
          href={customer ? `/clients/${customer.id}` : "/clients"}
          className="page-reveal__item inline-flex min-h-11 items-center justify-center border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          {customer ? "Retour à la fiche" : "Retour au répertoire"}
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">La fiche n&apos;est pas enregistrée.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
          <LedgerSection
            index="01"
            eyebrow="Identité"
            title="Ce qui identifie le client"
            description="Le numéro de téléphone sert de clé de recherche ; un doublon est refusé."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="customer-name"
                label="Nom ou désignation"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                autoComplete="name"
                required
              />
              <TextField
                id="customer-phone"
                label="Téléphone"
                type="tel"
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                autoComplete="tel"
                hint="Au moins 8 chiffres, indicatif accepté."
                required
              />
              <TextField
                id="customer-city"
                label="Ville"
                value={draft.city}
                onChange={(event) => update("city", event.target.value)}
                autoComplete="address-level2"
                required
              />
              <TextField
                id="customer-email"
                label="E-mail (facultatif)"
                type="email"
                value={draft.email}
                onChange={(event) => update("email", event.target.value)}
                autoComplete="email"
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Livraison"
            title="Où et comment le joindre"
            description="Ces repères font gagner du temps au livreur, notamment au Port de Cotonou ou à la CNSS."
          >
            <div className="space-y-5">
              <TextField
                id="customer-address"
                label="Adresse principale"
                value={draft.addressLine}
                onChange={(event) => update("addressLine", event.target.value)}
                autoComplete="street-address"
                hint="Laissez vide pour un client qui ne se fait pas livrer."
              />
              <TextField
                id="customer-landmark"
                label="Repère"
                value={draft.landmark}
                onChange={(event) => update("landmark", event.target.value)}
                placeholder="Bâtiment, guichet, étage…"
              />
              <TextField
                id="customer-preferences"
                label="Habitudes utiles"
                value={draft.preferences}
                onChange={(event) => update("preferences", event.target.value)}
                hint="Séparez les éléments par une virgule. Cinq maximum."
              />
            </div>
          </LedgerSection>
        </div>

        <LedgerSection
          index="03"
          eyebrow="Notes"
          title="Ce qu'il faut retenir"
          description="Une note courte, compréhensible par une seule personne comme par une équipe."
        >
          <TextAreaField
            id="customer-notes"
            label="Note de service"
            value={draft.notes}
            onChange={(event) => update("notes", event.target.value)}
            placeholder="Ex. : appeler à l'arrivée, pas de sauce piquante…"
          />
        </LedgerSection>

        <ConsentField
          id="customer-consent"
          checked={consent}
          onChange={(checked) => {
            setConsent(checked);
            if (checked) setConsentError("");
          }}
          purpose="gérer la fiche de ce client (nom, contact, adresse et habitudes)"
          error={consentError}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
          <p className="text-xs text-ink-soft">
            Rien ne quitte cet appareil. La fiche reste sur cet appareil jusqu&apos;à sa
            suppression ou au branchement de la version en ligne.
          </p>
          <button
            type="submit"
            className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            {customer ? "Enregistrer les corrections" : "Créer la fiche"}
          </button>
        </div>
      </form>
    </div>
  );
}
