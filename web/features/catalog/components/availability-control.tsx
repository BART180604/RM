"use client";

import { useState, type FormEvent } from "react";
import type { CatalogItem } from "../types/catalog.types";
import { setItemAvailability } from "../services/menu-rules";
import { saveMenuItem } from "../services/local-menu";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, CheckIcon } from "@/shared/components/icons";
import { Button, TextField } from "@/shared/components/ui";

export function AvailabilityControl({ item }: { item: CatalogItem }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [author, setAuthor] = useState("Propriétaire");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function markUnavailable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      const saved = setItemAvailability(item, {
        availability: "INDISPONIBLE",
        reason,
        author,
        at: new Date().toISOString(),
      });
      saveMenuItem(saved);
      recordActivity({
        actor: author.trim() || "Propriétaire",
        action: "Plat rendu indisponible",
        targetType: "MENU",
        targetId: item.id,
        detail: `${item.name} · ${reason.trim()}`,
      });
      setOpen(false);
      setReason("");
      setFeedback("Plat marqué indisponible. La ligne reste dans la carte.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L'indisponibilité n'a pas pu être enregistrée.");
    }
  }

  function restore() {
    if (!window.confirm(`Remettre « ${item.name} » en service ?`)) {
      return;
    }
    setError("");
    setFeedback("");
    try {
      const saved = setItemAvailability(item, {
        availability: "DISPONIBLE",
        reason: "Remise en service décidée par l'exploitant.",
        author,
        at: new Date().toISOString(),
      });
      saveMenuItem(saved);
      recordActivity({
        actor: author.trim() || "Propriétaire",
        action: "Plat remis en service",
        targetType: "MENU",
        targetId: item.id,
        detail: item.name,
      });
      setFeedback("Plat remis en service. L'historique est conservé.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La remise en service a échoué.");
    }
  }

  return (
    <div className="space-y-2">
      {item.availability === "DISPONIBLE" ? (
        open ? (
          <form onSubmit={markUnavailable} className="space-y-3 border-l-2 border-warning bg-warning-surface/50 p-3">
            <p className="flex items-start gap-2 text-sm font-semibold text-warning-ink">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Rendre ce plat indisponible demande un motif.
            </p>
            <TextField
              id={`availability-reason-${item.id}`}
              label="Motif"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ex. : rupture d'approvisionnement"
              autoFocus
            />
            <TextField
              id={`availability-author-${item.id}`}
              label="Décidé par"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" size="sm">
                Confirmer l&apos;indisponibilité
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  setError("");
                }}
              >
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
            Rendre indisponible
          </Button>
        )
      ) : (
        <Button type="button" variant="secondary" size="sm" onClick={restore}>
          <CheckIcon className="h-4 w-4" />
          Remettre en service
        </Button>
      )}

      {error ? (
        <p className="text-sm font-medium text-danger-ink" role="alert">
          {error}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-sm font-medium text-forest-text" role="status">
          {feedback}
        </p>
      ) : null}
    </div>
  );
}
