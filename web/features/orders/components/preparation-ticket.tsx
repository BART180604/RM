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
        action={<StatusBadge tone="sage">ORD-05</StatusBadge>}
      />
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{ticket.orderId}</p>
            <p className="mt-1 text-sm font-bold text-ink">{ticket.customerLabel}</p>
          </div>
          <p className="text-sm font-semibold text-forest">{ticket.channelLabel}</p>
        </div>

        <ul className="space-y-3">
          {ticket.lines.map((line, index) => (
            <li key={`${ticket.orderId}-line-${index}`} className="rounded-2xl border border-border px-4 py-3">
              <p className="font-display text-lg text-ink">
                {line.quantity} × {line.name}
              </p>
              {line.options.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {line.options.map((option, optionIndex) => (
                    <li key={`${ticket.orderId}-option-${index}-${optionIndex}`} className="text-sm text-ink-soft">
                      {option}
                    </li>
                  ))}
                </ul>
              ) : null}
              {line.instruction ? (
                <p className="mt-2 rounded-xl bg-surface-muted px-3 py-2 text-sm font-medium text-ink">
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
          <p className="rounded-2xl bg-surface-muted px-4 py-3 text-sm text-ink">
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
          Ce ticket est un aperçu local : aucune préparation n’a été transmise à la cuisine.
        </p>
      </CardContent>
    </Card>
  );
}
