import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/shared/components/print-button";
import { StatusBadge } from "@/shared/components/ui";
import { getOrderRepository } from "@/features/storefront/services/order-repository";
import { formatMoney } from "@/features/storefront/services/money";
import {
  orderChannelLabels,
  orderStatusLabels,
  type OrderStatus,
} from "@/features/storefront/types/order.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";

export const metadata: Metadata = {
  title: "Ticket de préparation",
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
  dateStyle: "short",
  timeStyle: "short",
});

export default async function SiteOrderTicketPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const tenantId = demoTenantBrand.tenantId;
  const orders = await getOrderRepository().list(tenantId);
  const order = orders.find((entry) => entry.reference === reference);
  if (!order) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/parametres/site/commandes"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-text hover:text-brand"
        >
          ← Retour aux commandes
        </Link>
        <PrintButton label="Imprimer le ticket" />
      </div>

      <article className="ticket-sheet border border-border bg-surface p-6 shadow-soft">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-4">
          <div>
            <p className="eyebrow text-brand">Ticket de préparation</p>
            <h1 className="mt-1 font-display text-3xl leading-none text-ink">{order.reference}</h1>
            <p className="mt-2 text-sm text-ink-soft">
              {dateFormat.format(new Date(order.createdAt))} · {orderChannelLabels[order.channel]}
              {order.tableLabel ? ` · Table ${order.tableLabel}` : ""}
            </p>
          </div>
          <StatusBadge tone={statusTone[order.status]}>{orderStatusLabels[order.status]}</StatusBadge>
        </header>

        <p className="mt-3 text-sm text-ink">
          <span className="font-semibold">{order.customerName}</span>
          <span className="text-ink-soft"> · commande passée depuis le site</span>
        </p>

        <ul className="mt-4 space-y-3">
          {order.lines.map((line) => (
            <li key={line.id} className="border-b border-border/60 pb-3 last:border-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-display text-xl leading-tight text-ink">
                  {line.quantity} × {line.name}
                </p>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                  {formatMoney(line.lineTotal)}
                </p>
              </div>
              {line.selections.length > 0 ? (
                <p className="mt-1 text-sm text-ink-soft">
                  {line.selections
                    .map((selection) => `${selection.groupLabel} : ${selection.choiceLabel}`)
                    .join(" · ")}
                </p>
              ) : null}
              {line.instruction ? (
                <p className="mt-1 border-l-2 border-warning pl-2 text-sm font-semibold text-warning-ink">
                  {line.instruction}
                </p>
              ) : null}
            </li>
          ))}
        </ul>

        {order.note ? (
          <p className="mt-3 border-l-2 border-warning pl-2 text-sm text-warning-ink">
            Note : {order.note}
          </p>
        ) : null}

        <footer className="mt-4 flex items-baseline justify-between border-t-2 border-ink pt-3">
          <span className="eyebrow text-ink-soft">Total</span>
          <span className="font-display text-2xl text-ink tabular-nums">{formatMoney(order.total)}</span>
        </footer>

        <p className="mt-4 text-[0.68rem] leading-5 text-ink-soft">
          Aucun paiement n&apos;est confirmé par ce ticket. Le règlement se vérifie à la remise.
        </p>
      </article>
    </div>
  );
}
