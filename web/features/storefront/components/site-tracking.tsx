import Link from "next/link";
import { formatMoney } from "../services/money";
import { maskPhone } from "../services/order-rules";
import {
  orderChannelLabels,
  orderStatusLabels,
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
