"use client";

import { useActionState } from "react";
import type { ReservationActionState } from "../types/reservation.types";

export function ReservationForm({
  action,
  idempotencyKey,
}: {
  action: (
    state: ReservationActionState,
    formData: FormData,
  ) => Promise<ReservationActionState>;
  idempotencyKey: string;
}) {
  const [state, formAction, pending] = useActionState<ReservationActionState, FormData>(
    action,
    { status: "idle", message: "" },
  );

  if (state.status === "success") {
    return (
      <div className="site-checkout" role="status">
        <p className="site-checkout__note">{state.message}</p>
        <p className="site-checkout__note">
          Aucun paiement n&apos;est demandé en ligne pour une réservation.
        </p>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="site-checkout"
      onSubmit={(event) => {
        // L'instant est calculé dans le fuseau du navigateur du client,
        // jamais dans celui du serveur.
        const form = event.currentTarget;
        const date = form.elements.namedItem("date");
        const time = form.elements.namedItem("time");
        const reservedAt = form.elements.namedItem("reservedAt");
        if (
          date instanceof HTMLInputElement &&
          time instanceof HTMLInputElement &&
          reservedAt instanceof HTMLInputElement &&
          date.value &&
          time.value
        ) {
          reservedAt.value = new Date(`${date.value}T${time.value}`).toISOString();
        }
      }}
    >
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="reservedAt" />

      <div className="site-checkout__grid">
        <label className="site-checkout__field">
          Nom
          <input name="clientName" required autoComplete="name" maxLength={120} />
        </label>
        <label className="site-checkout__field">
          Téléphone
          <input name="phone" required autoComplete="tel" inputMode="tel" maxLength={32} />
        </label>
        <label className="site-checkout__field">
          Date
          <input type="date" name="date" required />
        </label>
        <label className="site-checkout__field">
          Heure
          <input type="time" name="time" required />
        </label>
        <label className="site-checkout__field">
          Couverts
          <input type="number" name="covers" min={1} max={40} defaultValue={2} required />
        </label>
        <label className="site-checkout__field">
          Préférences
          <input name="preferences" maxLength={500} placeholder="Terrasse, sans bruit…" />
        </label>
        <label className="site-checkout__field site-checkout__field--wide">
          Note pour la maison
          <textarea name="notes" rows={2} maxLength={500} />
        </label>
      </div>

      {state.status === "error" ? (
        <p role="alert" className="site-checkout__error">
          {state.message}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="site-checkout__submit">
        {pending ? "Envoi…" : "Demander une table"}
      </button>

      <p className="site-checkout__note">
        La demande est transmise à la maison. Elle n&apos;est confirmée qu&apos;après son
        accord.
      </p>
    </form>
  );
}
