import { buildPreparationTicket, formatAmount } from "../services/order-draft";
import type { OrderDraft } from "../types/order-draft";
import { Card, CardContent, CardHeader, StatusBadge } from "@/shared/components/ui";

export function PreparationTicket({ order }: { order: OrderDraft }) {
  const ticket = buildPreparationTicket(order);

  return (
    <Card className="border-forest/25">
      <CardHeader
        title="Ticket de préparation"
        description="Les personnalisations validées sont restituées telles quelles."
        action={<StatusBadge tone="sage">Ticket cuisine</StatusBadge>}
      />
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-micro text-ink-soft">{ticket.orderId}</p>
            <p className="mt-1 text-base font-bold text-ink">{ticket.customerLabel}</p>
          </div>
          <p className="text-sm font-semibold text-forest-text">{ticket.channelLabel}</p>
        </div>

        <ul className="space-y-3">
          {ticket.lines.map((line, index) => (
            <li key={`${ticket.orderId}-line-${index}`} className="rounded-2xl border border-border px-4 py-3">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-forest px-2 font-display text-xl leading-none text-surface tabular-nums"
                  aria-hidden="true"
                >
                  {line.quantity}×
                </span>
                <p className="text-xl font-bold leading-snug text-ink sm:text-2xl">
                  <span className="sr-only">Quantité {line.quantity} : </span>
                  {line.name}
                </p>
              </div>
              {line.options.length > 0 ? (
                <ul className="mt-3 space-y-1.5 border-l-4 border-brand/60 pl-3">
                  {line.options.map((option, optionIndex) => (
                    <li
                      key={`${ticket.orderId}-option-${index}-${optionIndex}`}
                      className="text-base font-medium leading-6 text-ink"
                    >
                      {option}
                    </li>
                  ))}
                </ul>
              ) : null}
              {line.instruction ? (
                <p className="mt-3 rounded-xl border-l-4 border-warning bg-warning-surface px-3 py-2 text-base font-semibold leading-6 text-warning-ink">
                  Instruction : {line.instruction}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-ink-soft tabular-nums">
                Prix unitaire conservé : {formatAmount(line.unitPriceCents, order.currency)}
              </p>
            </li>
          ))}
        </ul>

        {ticket.instruction ? (
          <p className="rounded-2xl border-l-4 border-warning bg-warning-surface px-4 py-3 text-base font-semibold leading-6 text-warning-ink">
            <span className="font-bold">Note générale :</span> {ticket.instruction}
          </p>
        ) : null}

        <div className="flex items-baseline justify-between border-t border-border pt-4">
          <span className="text-sm font-semibold text-ink">Total indicatif</span>
          <span className="font-display text-xl text-ink tabular-nums">
            {formatAmount(ticket.totalCents, order.currency)}
          </span>
        </div>

        <p className="text-xs leading-5 text-ink-soft">
          Aucune préparation n’a été transmise à la cuisine.
        </p>
      </CardContent>
    </Card>
  );
}
