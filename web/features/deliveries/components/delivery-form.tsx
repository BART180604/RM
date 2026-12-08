"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocalDeliveries } from "@/features/deliveries/hooks/use-local-deliveries";
import { demoDeliveries } from "@/features/deliveries/services/demo-deliveries";
import { createDelivery, destinationTypeLabel } from "@/features/deliveries/services/delivery-rules";
import { saveDelivery } from "@/features/deliveries/services/local-deliveries";
import type { Delivery, DestinationType } from "@/features/deliveries/types/deliveries.types";
import {
  Button,
  ConsentField,
  DemoNote,
  EmptyState,
  EditorialHeader,
  SelectField,
  TextField,
} from "@/shared/components/ui";

const destinationOptions: { value: DestinationType; label: string }[] = [
  { value: "bureau", label: destinationTypeLabel("bureau") },
  { value: "domicile", label: destinationTypeLabel("domicile") },
  { value: "autre", label: destinationTypeLabel("autre") },
];

type FormValues = {
  orderId: string;
  customerLabel: string;
  phone: string;
  address: string;
  landmark: string;
  destinationType: DestinationType;
  slotLabel: string;
  paymentOnDeliveryCents: string;
};

function valuesFrom(delivery: Delivery | undefined): FormValues {
  return {
    orderId: delivery?.orderId ?? "",
    customerLabel: delivery?.customerLabel ?? "",
    phone: delivery?.phone ?? "",
    address: delivery?.address ?? "",
    landmark: delivery?.landmark ?? "",
    destinationType: delivery?.destinationType ?? "bureau",
    slotLabel: delivery?.slotLabel ?? "",
    paymentOnDeliveryCents: String(delivery?.paymentOnDeliveryCents ?? 0),
  };
}

function DeliveryFormFields({ existing }: { existing?: Delivery }) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() => valuesFrom(existing));
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!consent) {
      setConsentError("Cochez cette case pour enregistrer la livraison.");
      return;
    }
    setConsentError("");
    try {
      const created = createDeliveryRecord(values);
      const delivery: Delivery = existing
        ? {
            ...created,
            id: existing.id,
            status: existing.status,
            assignedTo: existing.assignedTo,
            timeline: existing.timeline,
            createdAt: existing.createdAt,
            currency: existing.currency,
          }
        : created;
      saveDelivery(delivery);
      router.push(`/livraisons/${delivery.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d’enregistrer la livraison.");
    }
  }

  function createDeliveryRecord(current: FormValues): Delivery {
    return createDelivery({
      id: crypto.randomUUID(),
      orderId: current.orderId,
      orderLabel: current.orderId,
      customerLabel: current.customerLabel,
      phone: current.phone,
      address: current.address,
      landmark: current.landmark,
      destinationType: current.destinationType,
      slotLabel: current.slotLabel,
      paymentOnDeliveryCents: Number(current.paymentOnDeliveryCents),
      currency: "XOF",
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <EditorialHeader
          kicker="Livraisons"
          title={existing ? "Modifier la livraison" : "Nouvelle livraison"}
          description="Renseignez la commande et le lieu de livraison, puis vérifiez le montant à encaisser."
        />
        <DemoNote />
      </div>

      <p className="rounded-xl border-l-2 border-brand bg-brand-tint/60 px-4 py-3 text-sm text-ink-soft">
        Cette fiche reste sur cet appareil. Aucun paiement n’est confirmé et aucune position n’est suivie en continu.
      </p>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Commande et client</h2>
            <p className="ledger-panel__desc">La commande de référence et le client restent lisibles sur la fiche de livraison.</p>
          </div>
        </div>
        <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
          <TextField
            id="delivery-order-id"
            label="Numéro de commande"
            placeholder="Ex. : CMD-1041"
            value={values.orderId}
            onChange={(event) => update("orderId", event.target.value)}
            required
          />
          <TextField
            id="delivery-customer"
            label="Client ou service"
            placeholder="Ex. : Agence CNSS"
            value={values.customerLabel}
            onChange={(event) => update("customerLabel", event.target.value)}
            required
          />
          <TextField
            id="delivery-phone"
            label="Téléphone"
            type="tel"
            placeholder="Ex. : 97 12 34 56"
            value={values.phone}
            onChange={(event) => update("phone", event.target.value)}
            required
          />
          <TextField
            id="delivery-slot"
            label="Créneau"
            placeholder="Ex. : 11h30 – 12h30"
            value={values.slotLabel}
            onChange={(event) => update("slotLabel", event.target.value)}
            required
          />
        </div>
      </section>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Destination</h2>
            <p className="ledger-panel__desc">Adresse et repère textuels : aucune carte n’est utilisée.</p>
          </div>
        </div>
        <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField
              id="delivery-address"
              label="Adresse"
              placeholder="Ex. : Port de Cotonou"
              value={values.address}
              onChange={(event) => update("address", event.target.value)}
              required
            />
          </div>
          <TextField
            id="delivery-landmark"
            label="Repère"
            placeholder="Ex. : accueil, bâtiment administratif"
            value={values.landmark}
            onChange={(event) => update("landmark", event.target.value)}
          />
          <SelectField
            id="delivery-destination-type"
            label="Type de destination"
            value={values.destinationType}
            onChange={(event) => update("destinationType", event.target.value as DestinationType)}
            options={destinationOptions}
          />
        </div>
      </section>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Paiement à la livraison</h2>
            <p className="ledger-panel__desc">Montant en F CFA, saisi en unités entières sans décimale.</p>
          </div>
        </div>
        <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
          <TextField
            id="delivery-payment"
            label="Montant à la livraison"
            type="number"
            step="1"
            value={values.paymentOnDeliveryCents}
            onChange={(event) => update("paymentOnDeliveryCents", event.target.value)}
            trailing={<span className="text-sm font-semibold text-ink-soft">F</span>}
          />
        </div>
      </section>

      <ConsentField
        id="delivery-consent"
        checked={consent}
        onChange={(checked) => {
          setConsent(checked);
          if (checked) setConsentError("");
        }}
        purpose="préparer cette livraison (destinataire, téléphone, adresse et repère)"
        error={consentError}
      />

      {error ? (
        <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg">
          {existing ? "Enregistrer les modifications" : "Créer la livraison"}
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={() => router.push("/livraisons")}>
          Annuler
        </Button>
      </div>
    </form>
  );
}

export function DeliveryForm({ deliveryId }: { deliveryId?: string }) {
  const local = useLocalDeliveries();
  const existing = deliveryId
    ? local.find((item) => item.id === deliveryId) ?? demoDeliveries.find((item) => item.id === deliveryId)
    : undefined;

  if (deliveryId && !existing) {
    return (
      <EmptyState
        title="Livraison introuvable"
        description="Cette livraison n’existe pas sur cet appareil ni dans les exemples fournis."
        action={
          <Link
            href="/livraisons"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour aux livraisons
          </Link>
        }
      />
    );
  }

  return <DeliveryFormFields key={existing?.id ?? "nouvelle"} existing={existing} />;
}
