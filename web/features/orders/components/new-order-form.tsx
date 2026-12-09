"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { CatalogPicker } from "@/features/catalog/components/catalog-picker";
import type { OrderChannel, OrderLine } from "@/features/orders/types/order-draft";
import { CheckIcon, PlusIcon, XIcon } from "@/shared/components/icons";
import { Button, Card, CardContent, CardHeader, DemoNote, EditorialHeader, SelectField, StatusBadge, TextAreaField, TextField } from "@/shared/components/ui";
import {
  calculateLineTotalCents,
  calculateOrderTotalCents,
  createOrderDraft,
  formatAmount,
  formatChannelLabel,
} from "../services/order-draft";
import { saveDraft } from "../services/local-drafts";
import { clearPendingOrderLine, readPendingOrderLine } from "../services/pending-order-line";

const channelOptions: { value: OrderChannel; label: string }[] = [
  { value: "sur-place", label: "Sur place" },
  { value: "a-emporter", label: "À emporter" },
  { value: "livraison", label: "Livraison" },
];

const subscribeNothing = () => () => {};

export function NewOrderForm() {
  const router = useRouter();
  const idempotencyKeyRef = useRef<string | null>(null);
  const [customerLabel, setCustomerLabel] = useState("");
  const [channel, setChannel] = useState<OrderChannel>("sur-place");
  const [instruction, setInstruction] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [removedPendingId, setRemovedPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  // Lu seulement après l'hydratation : le serveur ne connaît pas le stockage de session.
  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const pendingLine = useMemo(() => (mounted ? readPendingOrderLine() : null), [mounted]);
  const allLines = useMemo(() => {
    if (
      pendingLine &&
      pendingLine.id !== removedPendingId &&
      !lines.some((line) => line.id === pendingLine.id)
    ) {
      return [pendingLine, ...lines];
    }
    return lines;
  }, [pendingLine, removedPendingId, lines]);

  function addLine(line: OrderLine) {
    setError("");
    setLines((current) => [...current, line]);
  }

  function removeLine(id: string) {
    if (pendingLine?.id === id) {
      setRemovedPendingId(id);
      clearPendingOrderLine();
      return;
    }
    setLines((current) => current.filter((line) => line.id !== id));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    try {
      const draft = createOrderDraft({
        id: crypto.randomUUID(),
        idempotencyKey: idempotencyKeyRef.current,
        customerLabel,
        channel,
        lines: allLines,
        instruction,
        createdAt: new Date().toISOString(),
      });
      saveDraft(draft);
      clearPendingOrderLine();
      setSaved(true);
      window.setTimeout(() => router.push(`/commandes/${draft.id}`), 320);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'enregistrer le brouillon.");
    }
  }

  const totalCents = calculateOrderTotalCents(allLines);

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <EditorialHeader
          kicker="Commandes"
          title="Nouvelle commande"
          description="Préparez la commande et ses personnalisations, puis vérifiez le ticket."
        />
        <DemoNote />
      </div>

      <p className="rounded-xl border-l-2 border-brand bg-brand-tint/60 px-4 py-3 text-sm text-ink-soft">
        Ce brouillon reste sur cet appareil. Aucune commande n’est envoyée, aucun paiement n’est confirmé.
      </p>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
        <div className="space-y-5">
          <Card variant="editorial">
            <CardHeader
              title="Service"
              description="Le libellé du client ou du service reste simple et lisible."
              action={<StatusBadge tone="neutral">Étapes 1 sur 3</StatusBadge>}
            />
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="order-customer"
                label="Client ou service"
                placeholder="Ex. : Comptoir Plateau"
                value={customerLabel}
                onChange={(event) => setCustomerLabel(event.target.value)}
                required
              />
              <SelectField
                id="order-channel"
                label="Canal"
                value={channel}
                onChange={(event) => setChannel(event.target.value as OrderChannel)}
                options={channelOptions}
              />
              <div className="sm:col-span-2">
                <TextAreaField
                  id="order-instruction"
                  label="Instruction générale"
                  placeholder="Ex. : appeler à l'arrivée, emballer les sauces séparément…"
                  value={instruction}
                  onChange={(event) => setInstruction(event.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <CatalogPicker onAdd={addLine} />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader
              title="Récapitulatif"
              description="Le prix est affiché en F CFA, sans décimale."
              action={<StatusBadge tone="sage">{allLines.length} ligne{allLines.length > 1 ? "s" : ""}</StatusBadge>}
            />
            <CardContent className="space-y-4">
              {allLines.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-ink-soft">
                  Ajoutez un plat pour voir le récapitulatif.
                </p>
              ) : (
                <ul className="space-y-3">
                  {allLines.map((line) => (
                    <li key={line.id} className="border-b border-border/60 py-3 last:border-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink">
                            {line.quantity} × {line.nameSnapshot}
                          </p>
                          {line.options.length > 0 ? (
                            <p className="mt-1 text-xs leading-5 text-ink-soft">
                              {line.options.map((option) => option.choiceLabel).join(" · ")}
                            </p>
                          ) : null}
                          {line.instruction ? (
                            <p className="mt-1 text-xs italic text-ink-soft">« {line.instruction} »</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-danger-surface hover:text-danger-ink"
                          aria-label={`Retirer ${line.nameSnapshot}`}
                        >
                          <XIcon className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 text-right text-sm font-semibold text-forest-text tabular-nums">
                        {formatAmount(calculateLineTotalCents(line), "XOF")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-baseline justify-between border-t border-border pt-4">
                <span className="text-sm font-semibold text-ink">Total indicatif</span>
                <span className="font-display text-2xl text-ink tabular-nums">{formatAmount(totalCents, "XOF")}</span>
              </div>

              <p className="text-xs leading-5 text-ink-soft">
                Canal : {formatChannelLabel(channel)}. Le paiement n’est pas traité ici.
              </p>

              {error ? (
                <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                variant="terracotta"
                size="lg"
                fullWidth
                disabled={allLines.length === 0 || saved}
                className={`order-save-button min-h-[52px] ${saved ? "success-pulse" : ""}`}
                aria-label={saved ? "Brouillon enregistré sur cet appareil" : "Enregistrer le brouillon ici"}
              >
                <span className={`confirmation-icon ${saved ? "is-confirmed" : ""}`} aria-hidden="true">
                  <PlusIcon className="confirmation-icon__before h-4 w-4" />
                  <CheckIcon className="confirmation-icon__after h-4 w-4" />
                </span>
                <span>{saved ? "Brouillon enregistré" : "Enregistrer le brouillon ici"}</span>
              </Button>
              <span className="sr-only" role="status" aria-live="polite">
                {saved ? "Brouillon enregistré sur cet appareil. Ouverture de la fiche." : ""}
              </span>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}
