import Link from "next/link";
import { formatMoney, money } from "../services/money";
import { maskPhone } from "../services/order-rules";
import type { ApiTrackedOrder } from "../services/public-order-api";
import {
  orderChannelLabels,
  orderStatusLabels,
  type OrderChannel,
  type OrderStatus,
  type PublicOrder,
} from "../types/order.types";
import { ClearCartAfterOrder } from "./clear-cart-after-order";

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Porto-Novo",
  dateStyle: "medium",
  timeStyle: "short",
});

export function SiteTracking({ order, slug }: { order: PublicOrder; slug: string }) {
  return (
    <div className="site-tracking">
      <ClearCartAfterOrder slug={slug} createdAt={order.createdAt} />

      <p className="site-tracking__eyebrow">Suivi de commande</p>
      <h1 className="site-tracking__title">{order.reference}</h1>
      <p className="site-tracking__status">{orderStatusLabels[order.status]}</p>

      <dl className="site-tracking__meta">
        <div>
          <dt>Passée le</dt>
          <dd>{dateFormat.format(new Date(order.createdAt))}</dd>
        </div>
        <div>
          <dt>Mode</dt>
          <dd>{orderChannelLabels[order.channel]}</dd>
        </div>
        {order.tableLabel ? (
          <div>
            <dt>Table</dt>
            <dd>{order.tableLabel}</dd>
          </div>
        ) : null}
        <div>
          <dt>Téléphone</dt>
          <dd>{maskPhone(order.customerPhone)}</dd>
        </div>
      </dl>

      <ul className="site-tracking__lines">
        {order.lines.map((line) => (
          <li key={line.id}>
            <span>
              {line.quantity} × {line.name}
              {line.selections.length > 0
                ? ` · ${line.selections.map((selection) => selection.choiceLabel).join(", ")}`
                : ""}
              {line.instruction ? ` · ${line.instruction}` : ""}
            </span>
            <span>{formatMoney(line.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <p className="site-tracking__total">
        Total
        <strong>{formatMoney(order.total)}</strong>
      </p>

      <ol className="site-tracking__history">
        {order.history.map((entry) => (
          <li key={`${entry.at}-${entry.label}`}>
            <time dateTime={entry.at}>{dateFormat.format(new Date(entry.at))}</time>
            <span>{entry.label}</span>
          </li>
        ))}
      </ol>

      <p className="site-tracking__note">
        Conservez ce lien : il contient le jeton de suivi. Un simple numéro de commande ne suffit
        pas à ouvrir cette page.
      </p>

      <Link href={`/r/${slug}`} className="site-tracking__back">
        Retour à la maison
      </Link>
    </div>
  );
}

const paymentStateLabels: Record<string, string> = {
  UNPAID: "Non réglé",
  PARTIALLY_PAID: "Partiellement réglé",
  PAID: "Réglé",
  PARTIALLY_REFUNDED: "Partiellement remboursé",
  REFUNDED: "Remboursé",
};

function trackingStatus(states: ApiTrackedOrder["states"]): OrderStatus {
  if (states.orderState === "CANCELLED") return "ANNULEE";
  if (states.fulfilmentState === "DELIVERED" || states.fulfilmentState === "HANDED_OVER") {
    return "SERVIE";
  }
  if (states.preparationState === "READY") return "PRETE";
  if (states.preparationState === "PREPARING" || states.preparationState === "PARTIALLY_READY") {
    return "EN_PREPARATION";
  }
  return "RECUE";
}

function trackingChannel(channel: string): OrderChannel {
  if (channel === "DELIVERY") return "LIVRAISON";
  if (channel === "ON_SITE" || channel === "PREORDER") return "SUR_PLACE";
  return "A_EMPORTER";
}

/** Suivi réel : lit la commande publique par jeton, jamais un identifiant seul. */
export function SiteTrackingLive({
  order,
  slug,
}: {
  order: ApiTrackedOrder;
  slug: string;
}) {
  const status = trackingStatus(order.states);
  return (
    <div className="site-tracking">
      <ClearCartAfterOrder slug={slug} createdAt={order.createdAt} />

      <p className="site-tracking__eyebrow">Suivi de commande</p>
      <h1 className="site-tracking__title">Commande n° {order.number}</h1>
      <p className="site-tracking__status">{orderStatusLabels[status]}</p>

      <dl className="site-tracking__meta">
        <div>
          <dt>Passée le</dt>
          <dd>{dateFormat.format(new Date(order.createdAt))}</dd>
        </div>
        <div>
          <dt>Mode</dt>
          <dd>{orderChannelLabels[trackingChannel(order.channel)]}</dd>
        </div>
        <div>
          <dt>Paiement</dt>
          <dd>{paymentStateLabels[order.states.paymentState] ?? order.states.paymentState}</dd>
        </div>
      </dl>

      <ul className="site-tracking__lines">
        {order.lines.map((line, index) => (
          <li key={`${line.name}-${index}`}>
            <span>
              {line.quantity} × {line.name}
            </span>
            <span>{formatMoney(money(line.lineTotalCents, "XOF"))}</span>
          </li>
        ))}
      </ul>

      <p className="site-tracking__total">
        Total
        <strong>{formatMoney(money(order.totalCents, "XOF"))}</strong>
      </p>

      <p className="site-tracking__note">
        Conservez ce lien : il contient le jeton de suivi. La maison confirme la commande avant
        sa préparation ; aucun paiement n&apos;est affirmé sans preuve.
      </p>

      <Link href={`/r/${slug}`} className="site-tracking__back">
        Retour à la maison
      </Link>
    </div>
  );
}
