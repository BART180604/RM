import type { Metadata } from "next";
import Link from "next/link";
import { EditorialHeader, StatusBadge } from "@/shared/components/ui";
import { getOrderRepository } from "@/features/storefront/services/order-repository";
import { formatMoney } from "@/features/storefront/services/money";
import { maskPhone, nextOrderStatuses } from "@/features/storefront/services/order-rules";
import {
  orderChannelLabels,
  orderStatusLabels,
  type OrderStatus,
} from "@/features/storefront/types/order.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";
import { getTenantRepository } from "@/features/tenants/services/tenant-repository";
import { advanceOrderAction } from "./actions";

export const metadata: Metadata = {
  title: "Commandes du site",
  robots: { index: false, follow: false },
};

const statusTone: Record<OrderStatus, "neutral" | "warning" | "success" | "danger" | "sage"> = {
  RECUE: "warning",
  EN_PREPARATION: "sage",
  PRETE: "success",
  SERVIE: "neutral",
  ANNULEE: "danger",
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Porto-Novo",
  dateStyle: "medium",
  timeStyle: "short",
});

export default async function SiteOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { erreur } = await searchParams;
  const tenantId = demoTenantBrand.tenantId;
  const tenant = await getTenantRepository().findById(tenantId);
  const orders = (await getOrderRepository().list(tenantId))
    .slice()
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return (
    <div className="space-y-8">
      <EditorialHeader
        kicker="Mon site internet · commandes"
        title="Les commandes reçues sur le site."
        description="Chaque changement est horodaté et visible par le client dans son suivi. Une annulation exige un motif."
        action={
          <Link href="/parametres/site" className="editorial-header__back">
            Retour au site
          </Link>
        }
      />

      {erreur ? (
        <p role="alert" className="border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
          {decodeURIComponent(erreur)}
        </p>
      ) : null}

      {orders.length === 0 ? (
        <p className="ledger-panel text-sm text-ink-soft">
          Aucune commande reçue sur cet appareil pour l&apos;instant. Les commandes passées depuis
          le site public apparaîtront ici.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const next = nextOrderStatuses(order.status);
            return (
              <article key={order.trackingToken} className="ledger-panel">
                <div className="ledger-panel__head">
                  <div>
                    <h2 className="ledger-panel__title">{order.reference}</h2>
                    <p className="ledger-panel__desc">
                      {dateFormat.format(new Date(order.createdAt))} ·{" "}
                      {orderChannelLabels[order.channel]} · {formatMoney(order.total)}
                    </p>
                  </div>
                  <StatusBadge tone={statusTone[order.status]}>
                    {orderStatusLabels[order.status]}
                  </StatusBadge>
                </div>
                <div className="ledger-panel__body space-y-3">
                  <p className="text-sm text-ink">
                    {order.customerName} · {maskPhone(order.customerPhone)}
                    {order.tableLabel ? ` · Table ${order.tableLabel}` : ""}
                  </p>
                  <ul className="space-y-1 text-sm text-ink-soft">
                    {order.lines.map((line) => (
                      <li key={line.id} className="flex justify-between gap-2">
                        <span>
                          {line.quantity} × {line.name}
                          {line.selections.length > 0
                            ? ` · ${line.selections.map((selection) => selection.choiceLabel).join(", ")}`
                            : ""}
                          {line.instruction ? ` · ${line.instruction}` : ""}
                        </span>
                        <span className="tabular-nums">{formatMoney(line.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-end gap-3 border-t border-border/60 pt-3">
                    <Link
                      href={`/r/${tenant?.slug ?? "rive-dore"}/suivi/${order.trackingToken}`}
                      className="inline-flex min-h-11 items-center rounded-pill border border-border px-4 text-xs font-semibold text-forest-text transition-colors hover:bg-sage-pale"
                    >
                      Ouvrir le suivi client
                    </Link>
                    <Link
                      href={`/parametres/site/commandes/${order.reference}`}
                      className="inline-flex min-h-11 items-center rounded-pill border border-border px-4 text-xs font-semibold text-forest-text transition-colors hover:bg-sage-pale"
                    >
                      Ticket de préparation
                    </Link>

                    {next.length === 0 ? (
                      <p className="text-xs text-ink-soft">Commande terminée, plus aucun changement.</p>
                    ) : (
                      <form
                        action={advanceOrderAction.bind(null, order.reference)}
                        className="flex flex-wrap items-end gap-2"
                      >
                        <label className="flex flex-col gap-1 text-[0.62rem] font-bold uppercase tracking-micro text-ink-soft">
                          Nouveau statut
                          <select
                            name="status"
                            className="min-h-11 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-ink"
                          >
                            {next.map((status) => (
                              <option key={status} value={status}>
                                {orderStatusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-[0.62rem] font-bold uppercase tracking-micro text-ink-soft">
                          Motif (annulation)
                          <input
                            name="reason"
                            maxLength={200}
                            className="min-h-11 w-44 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-ink"
                          />
                        </label>
                        <button
                          type="submit"
                          className="inline-flex min-h-11 items-center rounded-pill bg-forest px-4 text-xs font-semibold text-white transition-colors hover:bg-forest-strong"
                        >
                          Appliquer
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
