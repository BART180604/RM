"use client";

import Link from "next/link";
import { useCart } from "../hooks/use-cart";
import { cartTotals, changeQuantity, maxLineQuantity, removeLine, resolveSelections } from "../services/cart-rules";
import { clearCart, saveCartLines } from "../services/local-cart";
import { formatMoney } from "../services/money";
import type { PublicCatalogItem } from "../types/catalog.types";

function lineIssue(line: { itemId: string; selections: readonly { choiceId: string }[] }, items: readonly PublicCatalogItem[]): string | null {
  const item = items.find((entry) => entry.id === line.itemId);
  if (!item) {
    return "Plat retiré de la carte";
  }
  if (!item.available) {
    return "Plat indisponible";
  }
  const { errors } = resolveSelections(
    item,
    line.selections.map((selection) => selection.choiceId),
  );
  return errors[0] ?? null;
}

export function SiteCartPage({
  slug,
  catalogItems,
}: {
  slug: string;
  catalogItems: readonly PublicCatalogItem[];
}) {
  const lines = useCart(slug);

  if (lines.length === 0) {
    return (
      <div className="site-cart">
        <h1 className="site-cart__title">Votre panier</h1>
        <p className="site-cart__empty">Il est vide pour l&apos;instant.</p>
        <Link href={`/r/${slug}/menu`} className="site-cart__cta">
          Voir la carte
        </Link>
      </div>
    );
  }

  const totals = cartTotals(lines);
  const issues = lines
    .map((line) => ({ line, issue: lineIssue(line, catalogItems) }))
    .filter((entry): entry is { line: (typeof lines)[number]; issue: string } => entry.issue !== null);

  return (
    <div className="site-cart">
      <h1 className="site-cart__title">Votre panier</h1>

      <ul className="site-cart__lines">
        {lines.map((line) => (
          <li key={line.id} className="site-cart__line">
            <div className="site-cart__line-main">
              <p className="site-cart__line-name">{line.name}</p>
              {line.selections.length > 0 ? (
                <p className="site-cart__line-options">
                  {line.selections.map((selection) => selection.choiceLabel).join(" · ")}
                </p>
              ) : null}
              {line.instruction ? (
                <p className="site-cart__line-note">{line.instruction}</p>
              ) : null}
            </div>

            <div
              className="site-cart__line-qty"
              role="group"
              aria-label={`Quantité de ${line.name}`}
            >
              <button
                type="button"
                onClick={() => saveCartLines(slug, changeQuantity(lines, line.id, line.quantity - 1))}
                aria-label="Diminuer la quantité"
              >
                −
              </button>
              <span aria-live="polite">{line.quantity}</span>
              <button
                type="button"
                onClick={() => saveCartLines(slug, changeQuantity(lines, line.id, line.quantity + 1))}
                aria-label="Augmenter la quantité"
                disabled={line.quantity >= maxLineQuantity}
              >
                +
              </button>
            </div>

            <p className="site-cart__line-total">{formatMoney(line.lineTotal)}</p>

            <button
              type="button"
              onClick={() => saveCartLines(slug, removeLine(lines, line.id))}
              className="site-cart__remove"
              aria-label={`Retirer ${line.name}`}
            >
              Retirer
            </button>
          </li>
        ))}
      </ul>

      {issues.length > 0 ? (
        <div role="alert" className="site-cart__warning">
          <p className="font-semibold">
            {issues.length} ligne{issues.length > 1 ? "s" : ""} à réconcilier avant de commander :
          </p>
          <ul>
            {issues.map(({ line, issue }) => (
              <li key={line.id}>
                {line.name} · {issue}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              saveCartLines(
                slug,
                lines.filter((line) => lineIssue(line, catalogItems) === null),
              )
            }
            className="site-cart__reconcile"
          >
            Retirer les lignes indisponibles
          </button>
        </div>
      ) : null}

      <div className="site-cart__footer">
        <p className="site-cart__total">
          Total
          <strong>{formatMoney(totals)}</strong>
        </p>
        <div className="site-cart__actions">
          <button type="button" onClick={() => clearCart(slug)} className="site-cart__clear">
            Vider
          </button>
          {issues.length > 0 ? (
            <span className="site-cart__cta site-cart__cta--disabled" aria-disabled="true">
              Passer commande
            </span>
          ) : (
            <Link href={`/r/${slug}/commande`} className="site-cart__cta">
              Passer commande
            </Link>
          )}
        </div>
      </div>

      <p className="site-cart__note">
        Aucun paiement en ligne dans cet aperçu : le règlement se fait à la remise.
      </p>
    </div>
  );
}
