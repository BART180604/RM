"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PaymentMethodKey } from "@/features/settings/types/settings.types";
import { paymentMethodLabels } from "@/features/settings/services/settings-rules";
import { AlertIcon, CheckIcon } from "@/shared/components/icons";
import { Button, TextField } from "@/shared/components/ui";
import { useLocalOnboarding } from "../hooks/use-local-onboarding";
import {
  applyOnboardingPayments,
  saveOnboarding,
} from "../services/local-onboarding";
import {
  hasErrors,
  nextStepHref,
  validatePayments,
} from "../services/onboarding-rules";

const methodOrder: PaymentMethodKey[] = ["especes", "mobile-money", "carte", "cheque"];

const methodDescriptions: Record<PaymentMethodKey, string> = {
  especes: "Encaissement au comptoir, immédiat et traçable.",
  "mobile-money": "MTN MoMo, Moov Money ou autre service local. La confirmation viendra du prestataire.",
  carte: "Terminal bancaire. Aucun numéro de carte n'est saisi ni stocké ici.",
  cheque: "Encaissement différé : le paiement reste à vérifier avant d'être déclaré reçu.",
};

export function OnboardingPaymentForm() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [methods, setMethods] = useState<PaymentMethodKey[]>([]);
  const [provider, setProvider] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"paymentMethods" | "mobileMoneyProvider", string>>>(
    {},
  );

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    setMethods(onboarding.paymentMethods);
    setProvider(onboarding.mobileMoneyProvider);
  }, [onboarding.mobileMoneyProvider, onboarding.paymentMethods]);

  function toggleMethod(method: PaymentMethodKey) {
    setMethods((current) =>
      current.includes(method)
        ? current.filter((entry) => entry !== method)
        : [...current, method],
    );
    setErrors((current) => ({ ...current, paymentMethods: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validatePayments(methods, provider);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }
    const saved = saveOnboarding({ paymentMethods: methods, mobileMoneyProvider: provider });
    applyOnboardingPayments(saved);
    router.push(nextStepHref(5));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold text-ink">
          Quels moyens de paiement utilisez-vous ?
        </legend>
        <p className="mt-1 text-sm text-ink-soft">
          Choisissez uniquement ce qui existe réellement dans votre restaurant. Les intégrations
          seront ajoutées dans la version en ligne.
        </p>
        <div className="mt-3 space-y-3">
          {methodOrder.map((method) => {
            const checked = methods.includes(method);
            return (
              <label
                key={method}
                className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors duration-quick focus-within:outline focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${
                  checked
                    ? "border-forest bg-sage-pale"
                    : "border-border bg-surface hover:bg-surface-muted"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleMethod(method)}
                  className="sr-only"
                />
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-ink/30 bg-surface">
                  {checked ? <CheckIcon className="h-4 w-4 text-forest-text" /> : null}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold text-ink">
                    {paymentMethodLabels[method]}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-ink-soft">
                    {methodDescriptions[method]}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.paymentMethods ? (
          <p className="mt-2 text-sm font-medium text-danger" role="alert">
            {errors.paymentMethods}
          </p>
        ) : null}
      </fieldset>

      {methods.includes("mobile-money") ? (
        <TextField
          id="onboarding-mobile-money-provider"
          label="Service de mobile money"
          value={provider}
          onChange={(event) => {
            setProvider(event.target.value);
            setErrors((current) => ({ ...current, mobileMoneyProvider: undefined }));
          }}
          error={errors.mobileMoneyProvider}
          placeholder="Ex. : MTN MoMo, Moov Money"
          hint="Ce nom sera reporté dans les paramètres de paiement."
          required
        />
      ) : null}

      <p className="flex items-start gap-2 rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning-ink" />
        Aucun paiement n&apos;est traité ici. Un paiement électronique ne sera jamais affiché comme
        reçu sans confirmation du prestataire.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="submit" size="lg" fullWidth>
          Continuer
        </Button>
        <Link
          href="/onboarding/menu"
          className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border px-5 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted"
        >
          Retour
        </Link>
      </div>
    </form>
  );
}
