"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useCart } from "../hooks/use-cart";
import { cartTotals } from "../services/cart-rules";
import { formatMoney } from "../services/money";
import {
  orderChannelLabels,
  orderChannels,
  type OrderActionState,
} from "../types/order.types";

export function CheckoutForm({
  slug,
  action,
  idempotencyKey,
}: {
  slug: string;
  action: (state: OrderActionState, formData: FormData) => Promise<OrderActionState>;
  idempotencyKey: string;
}) {
  const lines = useCart(slug);
  const [state, formAction, pending] = useActionState(action, { error: "" });

  if (lines.length === 0) {
    return (
      <p className="site-cart__empty">
        Votre panier est vide.{" "}
        <Link href={`/r/${slug}/menu`} className="underline underline-offset-4">
          Voir la carte
        </Link>
      </p>
    );
  }

  const submitted = lines.map((line) => ({
    itemId: line.itemId,
    quantity: line.quantity,
    choiceIds: line.selections.map((selection) => selection.choiceId),
    instruction: line.instruction,
  }));

  return (
    <form action={formAction} className="site-checkout">
      <input type="hidden" name="lines" value={JSON.stringify(submitted)} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <div className="site-checkout__grid">
        <label className="site-checkout__field">
          Nom
          <input name="customerName" required autoComplete="name" maxLength={120} />
        </label>
        <label className="site-checkout__field">
          Téléphone
          <input name="customerPhone" required autoComplete="tel" inputMode="tel" maxLength={32} />
        </label>
        <label className="site-checkout__field">
          Mode
          <select name="channel" defaultValue="A_EMPORTER">
            {orderChannels.map((channel) => (
              <option key={channel} value={channel}>
                {orderChannelLabels[channel]}
              </option>
            ))}
          </select>
        </label>
        <label className="site-checkout__field">
          Table ou zone (si sur place)
          <input name="tableLabel" maxLength={40} />
        </label>
        <label className="site-checkout__field">
          Adresse de livraison (si livraison)
          <input name="deliveryAddress" maxLength={300} autoComplete="street-address" />
        </label>
        <label className="site-checkout__field site-checkout__field--wide">
          Note pour la maison
          <textarea name="note" rows={2} maxLength={500} />
        </label>
      </div>

      {state.error ? (
        <p role="alert" className="site-checkout__error">
          {state.error}
        </p>
      ) : null}

      <div className="site-checkout__summary">
        <span>{lines.length} ligne{lines.length > 1 ? "s" : ""}</span>
        <strong>{formatMoney(cartTotals(lines))}</strong>
      </div>

      <button type="submit" disabled={pending} className="site-checkout__submit">
        {pending ? "Envoi…" : "Envoyer la commande"}
      </button>

      <p className="site-checkout__note">
        Aucun paiement n&apos;est effectué en ligne. La commande est enregistrée sur cet appareil de
        démonstration, sans confirmation de paiement.
      </p>
    </form>
  );
}
