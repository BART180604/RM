"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocalMenu } from "@/features/catalog/hooks/use-local-menu";
import { saveMenuCategory, saveMenuItem } from "@/features/catalog/services/local-menu";
import { createCategory, createMenuItem } from "@/features/catalog/services/menu-rules";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, PlusIcon } from "@/shared/components/icons";
import { Button, StatusBadge, TextField } from "@/shared/components/ui";
import { useLocalOnboarding } from "../hooks/use-local-onboarding";
import { saveOnboarding } from "../services/local-onboarding";
import { hasErrors, nextStepHref, validateQuickItem } from "../services/onboarding-rules";
import type { OnboardingErrors } from "../types/onboarding.types";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .trim();
}

export function OnboardingMenuForm() {
  const router = useRouter();
  const menu = useLocalMenu();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [name, setName] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [price, setPrice] = useState(0);
  const [errors, setErrors] = useState<OnboardingErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    const firstCategory = menu.categories.find((category) => category.active);
    setCategoryName(firstCategory?.name ?? "Plats");
  }, [menu.categories]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");

    const matchingCategory = menu.categories.find(
      (category) => normalizeName(category.name) === normalizeName(categoryName),
    );
    const existingNames = menu.items
      .filter((item) =>
        matchingCategory ? item.categoryId === matchingCategory.id : false,
      )
      .map((item) => item.name);

    const nextErrors = validateQuickItem(
      { name, categoryName, priceCents: price },
      existingNames,
    );
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }

    const createdAt = new Date().toISOString();
    try {
      let categories = menu.categories;
      let category = matchingCategory;

      if (!category) {
        const created = createCategory(
          {
            name: categoryName,
            note: "Catégorie créée pendant la configuration initiale.",
          },
          {
            id: localId("CAT-LOCAL"),
            createdAt,
            existing: categories,
            menuId: menu.activeMenuId,
          },
        );
        saveMenuCategory(created);
        categories = [...categories, created];
        category = created;
      } else if (!category.active) {
        setError("Cette catégorie est fermée. Choisissez-en une autre ou créez une catégorie.");
        return;
      }

      const item = createMenuItem(
        {
          name,
          description: "",
          categoryId: category.id,
          unitPriceCents: price,
          prepMinutes: 15,
          imagePath: "",
          publicVisible: true,
          optionGroups: [],
        },
        {
          id: localId("PLAT-LOCAL"),
          createdAt,
          categories,
          existing: menu.items,
        },
      );
      saveMenuItem(item);
      saveOnboarding({
        quickItems: [
          ...onboarding.quickItems,
          {
            id: item.id,
            categoryId: category.id,
            categoryName: category.name,
            name: item.name,
            priceCents: item.unitPriceCents,
            createdAt,
          },
        ],
      });
      recordActivity({
        actor: "Propriétaire",
        action: "Plat ajouté pendant la configuration",
        targetType: "MENU",
        targetId: item.id,
        detail: `${item.name} · ${formatXofAmount(item.unitPriceCents)}`,
      });
      setName("");
      setPrice(0);
      setFeedback(
        `« ${item.name} » ajouté à la carte. Vous pourrez préciser la description et les options plus tard.`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Le plat n'a pas pu être ajouté.");
    }
  }

  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
        Ajoutez un ou deux plats pour donner une première forme à votre carte. Vous pourrez compléter la
        carte, les options et les photos depuis l&apos;écran Menu.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <TextField
          id="onboarding-item-name"
          label="Nom du plat"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
          error={errors.name}
          placeholder="Ex. : riz au poulet"
          required
        />
        <TextField
          id="onboarding-item-category"
          label="Catégorie"
          value={categoryName}
          onChange={(event) => {
            setCategoryName(event.target.value);
            setErrors((current) => ({ ...current, categoryName: undefined }));
          }}
          error={errors.categoryName}
          hint="Une catégorie du même nom est réutilisée, sinon elle est créée."
          placeholder="Ex. : plats"
          required
        />
        <TextField
          id="onboarding-item-price"
          label="Prix (FCFA)"
          type="number"
          min={1}
          step={1}
          value={price}
          onChange={(event) => {
            setPrice(Number(event.target.value));
            setErrors((current) => ({ ...current, priceCents: undefined }));
          }}
          error={errors.priceCents}
          hint="Entier en F CFA : 1 500, jamais 1 500,00."
          required
        />

        {error ? (
          <p className="flex items-start gap-2 border-l-4 border-danger bg-danger-surface px-3 py-2 text-sm font-medium text-danger-ink" role="alert">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}
        {feedback ? (
          <p className="border-l-4 border-success bg-sage-pale px-3 py-2 text-sm font-medium text-forest-text" role="status">
            {feedback}
          </p>
        ) : null}

        <Button type="submit" variant="secondary" fullWidth>
          <PlusIcon className="h-4 w-4" />
          Ajouter ce plat
        </Button>
      </form>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
          <p className="text-sm font-semibold text-ink">Plats ajoutés ici</p>
          <StatusBadge tone="lavender">
            {onboarding.quickItems.length} plat{onboarding.quickItems.length > 1 ? "s" : ""}
          </StatusBadge>
        </div>
        {onboarding.quickItems.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">
            Aucun plat ajouté pour l&apos;instant. Cette étape peut être passée : la carte restera
            disponible avec ses exemples.
          </p>
        ) : (
          <ul className="mt-2">
            {onboarding.quickItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 py-2 text-sm last:border-b-0"
              >
                <span className="text-ink">
                  {item.name}
                  <span className="ml-2 text-xs text-ink-soft">{item.categoryName}</span>
                </span>
                <span className="font-semibold text-forest-text tabular-nums">
                  {formatXofAmount(item.priceCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="button" size="lg" fullWidth onClick={() => router.push(nextStepHref(4))}>
          Continuer
        </Button>
        <Link
          href="/onboarding/activite"
          className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border px-5 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted"
        >
          Retour
        </Link>
      </div>
      <p className="text-center text-xs text-ink-soft">
        <Link href={nextStepHref(4)} className="underline decoration-border underline-offset-4">
          Passer cette étape
        </Link>{" "}
        — la carte peut être complétée plus tard.
      </p>
    </div>
  );
}
