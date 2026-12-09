"use client";

import Link from "next/link";
import { useState } from "react";
import { PlusIcon } from "@/shared/components/icons";
import { addLine, buildCartLine, resolveSelections } from "../services/cart-rules";
import { readCartLines, saveCartLines } from "../services/local-cart";
import { formatMoney, money } from "../services/money";
import type { PublicCatalogItem } from "../types/catalog.types";

export function DishOrderForm({ item, slug }: { item: PublicCatalogItem; slug: string }) {
  const [choiceIds, setChoiceIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instruction, setInstruction] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [added, setAdded] = useState(false);

  if (!item.available) {
    return (
      <p className="site-dish__note">
        Ce plat n&apos;est pas disponible. Demandez à la maison ce qu&apos;elle peut servir.
      </p>
    );
  }

  const extras = resolveSelections(item, choiceIds).selections.reduce(
    (total, selection) => total + selection.priceDelta.minorAmount,
    0,
  );
  const total = (item.price.minorAmount + extras) * quantity;

  function toggle(groupId: string, choiceId: string): void {
    setErrors([]);
    setAdded(false);
    setChoiceIds((current) => {
      const group = item.optionGroups.find((entry) => entry.id === groupId);
      if (!group) {
        return current;
      }
      if (current.includes(choiceId)) {
        return current.filter((id) => id !== choiceId);
      }
      const inGroup = current.filter((id) =>
        group.choices.some((choice) => choice.id === id),
      );
      if (inGroup.length >= group.maxSelections) {
        const oldest = inGroup[0];
        return [...current.filter((id) => id !== oldest), choiceId];
      }
      return [...current, choiceId];
    });
  }

  function add(): void {
    const resolved = resolveSelections(item, choiceIds);
    if (resolved.errors.length > 0) {
      setErrors(resolved.errors);
      return;
    }
    const line = buildCartLine({
      id: crypto.randomUUID(),
      item,
      selections: resolved.selections,
      quantity,
      instruction,
    });
    saveCartLines(slug, addLine(readCartLines(slug), line));
    setAdded(true);
  }

  return (
    <section className="site-order-form" aria-labelledby="order-form-title">
      <h2 id="order-form-title" className="site-order-form__title">
        Composer
      </h2>

      {item.optionGroups.map((group) => (
        <fieldset key={group.id} className="site-order-form__group">
          <legend className="site-order-form__legend">
            {group.label}
            <span>
              {group.required ? "obligatoire" : "facultatif"} · {group.minSelections} à{" "}
              {group.maxSelections}
            </span>
          </legend>
          {group.choices.map((choice) => (
            <label key={choice.id} className="site-order-form__choice">
              <input
                type="checkbox"
                checked={choiceIds.includes(choice.id)}
                onChange={() => toggle(group.id, choice.id)}
              />
              <span>{choice.label}</span>
              {choice.priceDeltaCents > 0 ? (
                <span className="tabular-nums">
                  + {formatMoney(money(choice.priceDeltaCents, item.price.currency))}
                </span>
              ) : null}
            </label>
          ))}
        </fieldset>
      ))}

      <div className="site-order-form__row">
        <label className="site-order-form__quantity">
          Quantité
          <select
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
          >
            {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <p className="site-order-form__total">
          Total
          <strong>{formatMoney(money(total, item.price.currency))}</strong>
        </p>
      </div>

      <label className="site-order-form__instruction">
        Instruction
        <textarea
          value={instruction}
          maxLength={500}
          rows={2}
          onChange={(event) => setInstruction(event.target.value)}
          placeholder="Sans piment, cuisson, allergie…"
        />
      </label>

      {errors.length > 0 ? (
        <ul role="alert" className="site-order-form__errors">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      <button type="button" onClick={add} className="site-order-form__submit">
        <PlusIcon className="h-4 w-4" />
        Ajouter au panier
      </button>

      {added ? (
        <p role="status" className="site-order-form__status">
          Ajouté au panier.{" "}
          <Link href={`/r/${slug}/panier`} className="underline underline-offset-4">
            Voir le panier
          </Link>
        </p>
      ) : null}
    </section>
  );
}
