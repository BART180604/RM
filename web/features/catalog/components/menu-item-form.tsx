"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { saveMenuItem } from "../services/local-menu";
import {
  createMenuItem,
  formatPrepMinutes,
  hasErrors,
  maxChoicesPerGroup,
  maxOptionGroups,
  menuItemToDraft,
  updateMenuItem,
  validateMenuDraft,
  type MenuErrors,
} from "../services/menu-rules";
import type {
  CatalogItem,
  CatalogItemDraft,
  CatalogOptionChoice,
  CatalogOptionGroup,
} from "../types/catalog.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { AlertIcon, ImageIcon, PlusIcon, XIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerSection,
  SelectField,
  SignalStrip,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

const emptyDraft: CatalogItemDraft = {
  name: "",
  description: "",
  categoryId: "",
  unitPriceCents: 0,
  prepMinutes: 15,
  imagePath: "",
  galleryImagePaths: [],
  ingredients: [],
  allergens: [],
  dietaryTags: [],
  optionGroups: [],
};

const catalogFactFields = [
  {
    key: "ingredients",
    id: "menu-item-ingredients",
    label: "Ingrédients connus",
    hint: "Une entrée par ligne. N’indiquez que les ingrédients confirmés par la cuisine.",
    placeholder: "Ex. : riz, tomate, poulet",
  },
  {
    key: "allergens",
    id: "menu-item-allergens",
    label: "Allergènes identifiés",
    hint: "Une entrée par ligne. Faites confirmer ces informations avant le service.",
    placeholder: "Ex. : arachide, lait",
  },
  {
    key: "dietaryTags",
    id: "menu-item-dietary-tags",
    label: "Caractéristiques alimentaires",
    hint: "Une entrée par ligne, uniquement si elle est vérifiée.",
    placeholder: "Ex. : végétarien, sans gluten",
  },
] as const;

export function MenuItemForm({ item }: { item?: CatalogItem }) {
  const router = useRouter();
  const menu = useLocalMenu();
  const [draft, setDraft] = useState<CatalogItemDraft>(() =>
    item
      ? menuItemToDraft(item)
      : {
          ...emptyDraft,
          categoryId: menu.categories.find((category) => category.active)?.id ?? "",
        },
  );
  const [errors, setErrors] = useState<MenuErrors>({});
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function update<K extends keyof CatalogItemDraft>(field: K, value: CatalogItemDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function updateGroup(index: number, patch: Partial<CatalogOptionGroup>) {
    setDraft((current) => ({
      ...current,
      optionGroups: current.optionGroups.map((group, groupIndex) =>
        groupIndex === index ? { ...group, ...patch } : group,
      ),
    }));
    setErrors((current) => ({ ...current, optionGroups: undefined }));
  }

  function toggleRequired(index: number, required: boolean) {
    setDraft((current) => ({
      ...current,
      optionGroups: current.optionGroups.map((group, groupIndex) =>
        groupIndex === index
          ? {
              ...group,
              required,
              minSelections: required ? Math.max(1, group.minSelections) : 0,
              maxSelections: Math.max(1, group.maxSelections),
            }
          : group,
      ),
    }));
    setErrors((current) => ({ ...current, optionGroups: undefined }));
  }

  function addGroup() {
    if (draft.optionGroups.length >= maxOptionGroups) {
      setErrors((current) => ({
        ...current,
        optionGroups: `${maxOptionGroups} groupes d'options au maximum.`,
      }));
      return;
    }
    setDraft((current) => ({
      ...current,
      optionGroups: [
        ...current.optionGroups,
        {
          id: localId("GRP"),
          label: "",
          required: false,
          minSelections: 0,
          maxSelections: 1,
          choices: [{ id: localId("CHOIX"), label: "", priceDeltaCents: 0 }],
        },
      ],
    }));
  }

  function removeGroup(index: number) {
    setDraft((current) => ({
      ...current,
      optionGroups: current.optionGroups.filter((_, groupIndex) => groupIndex !== index),
    }));
  }

  function addChoice(groupIndex: number) {
    const group = draft.optionGroups[groupIndex];
    if (!group || group.choices.length >= maxChoicesPerGroup) {
      return;
    }
    const choice: CatalogOptionChoice = {
      id: localId("CHOIX"),
      label: "",
      priceDeltaCents: 0,
    };
    updateGroup(groupIndex, { choices: [...group.choices, choice] });
  }

  function updateChoice(groupIndex: number, choiceIndex: number, patch: Partial<CatalogOptionChoice>) {
    const group = draft.optionGroups[groupIndex];
    if (!group) {
      return;
    }
    updateGroup(groupIndex, {
      choices: group.choices.map((choice, index) =>
        index === choiceIndex ? { ...choice, ...patch } : choice,
      ),
    });
  }

  function removeChoice(groupIndex: number, choiceIndex: number) {
    const group = draft.optionGroups[groupIndex];
    if (!group) {
      return;
    }
    updateGroup(groupIndex, {
      choices: group.choices.filter((_, index) => index !== choiceIndex),
    });
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      setImageError("Choisissez un fichier image (JPEG, PNG ou WebP).");
      return;
    }
    if (file.size > 2_000_000) {
      setImageError("L'image dépasse 2 Mo. Choisissez un fichier plus léger.");
      return;
    }
    setImageError("");
    setImageName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const nextErrors = validateMenuDraft(draft, menu.categories, menu.items, item?.id);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setError("Corrigez les champs signalés avant d'enregistrer.");
      return;
    }

    try {
      const saved = item
        ? updateMenuItem(item, draft, {
            categories: menu.categories,
            existing: menu.items,
            updatedAt: new Date().toISOString(),
          })
        : createMenuItem(draft, {
            id: localId("PLAT-LOCAL"),
            createdAt: new Date().toISOString(),
            categories: menu.categories,
            existing: menu.items,
          });
      saveMenuItem(saved);
      recordActivity({
        actor: "Propriétaire",
        action: item ? "Plat modifié" : "Plat ajouté",
        targetType: "MENU",
        targetId: saved.id,
        detail: `${saved.name} · ${formatXofAmount(saved.unitPriceCents)}`,
      });
      router.push(`/menu/${saved.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Le plat n'a pas pu être enregistré.");
    }
  }

  const categoryOptions = menu.categories.map((category) => ({
    value: category.id,
    label: category.active ? category.name : `${category.name} (fermée)`,
  }));
  const selectedCategory = menu.categories.find((category) => category.id === draft.categoryId);
  const previewImage = previewUrl || item?.imagePath || item?.galleryImagePaths?.[0] || "";

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Fiche plat · MENU-02 · MENU-04</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            {item ? "Corriger la fiche du plat" : "Inscrire un plat à la carte"}
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Un nom, un prix entier, une catégorie ouverte. Les options précisent les choix
            obligatoires et les suppléments sans jamais réécrire une commande passée.
          </p>
        </div>
        <Link
          href={item ? `/menu/${item.id}` : "/menu"}
          className="page-reveal__item inline-flex min-h-11 items-center justify-center border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          {item ? "Retour à la fiche" : "Retour à la carte"}
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Le plat n&apos;est pas enregistré.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
          <div className="space-y-10">
            <LedgerSection
              index="01"
              eyebrow="Identité"
              title="Ce que le client lit"
              description="Le prix est un entier en F CFA, sans décimale. Le temps de préparation guide le service."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id="menu-item-name"
                  label="Nom du plat"
                  value={draft.name}
                  onChange={(event) => update("name", event.target.value)}
                  error={errors.name}
                  required
                />
                <SelectField
                  id="menu-item-category"
                  label="Catégorie"
                  value={draft.categoryId}
                  onChange={(event) => update("categoryId", event.target.value)}
                  options={categoryOptions}
                  error={errors.categoryId}
                  hint="Une catégorie fermée ne peut pas recevoir de nouveau plat."
                />
                <TextField
                  id="menu-item-price"
                  label="Prix (FCFA)"
                  type="number"
                  min={1}
                  step={1}
                  value={draft.unitPriceCents}
                  onChange={(event) => update("unitPriceCents", Number(event.target.value))}
                  error={errors.unitPriceCents}
                  hint="Entier en F CFA : 1 500, jamais 1 500,00."
                  required
                />
                <TextField
                  id="menu-item-prep"
                  label="Préparation (minutes)"
                  type="number"
                  min={0}
                  max={240}
                  step={1}
                  value={draft.prepMinutes}
                  onChange={(event) => update("prepMinutes", Number(event.target.value))}
                  error={errors.prepMinutes}
                  hint="0 pour un plat servi immédiatement."
                />
              </div>
              <div className="mt-5">
                <TextAreaField
                  id="menu-item-description"
                  label="Description"
                  value={draft.description}
                  onChange={(event) => update("description", event.target.value)}
                  error={errors.description}
                  maxLength={280}
                  placeholder="Ex. : riz parfumé, poulet braisé, sauce tomate douce."
                  hint="280 caractères maximum. Restez factuel : aucun argument non vérifiable."
                />
              </div>
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {catalogFactFields.map((field) => (
                  <div key={field.key} className="space-y-2">
                    <label htmlFor={field.id} className="block text-sm font-semibold text-ink">
                      {field.label}
                    </label>
                    <textarea
                      id={field.id}
                      value={(draft[field.key] ?? []).join("\n")}
                      onChange={(event) =>
                        update(
                          field.key,
                          event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean),
                        )
                      }
                      rows={3}
                      maxLength={1000}
                      placeholder={field.placeholder}
                      className="min-h-24 w-full resize-y border border-border bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                      aria-describedby={`${field.id}-hint`}
                    />
                    <p id={`${field.id}-hint`} className="text-xs leading-5 text-ink-soft">
                      {field.hint}
                    </p>
                  </div>
                ))}
              </div>
            </LedgerSection>

            <LedgerSection
              index="02"
              eyebrow="Photo"
              title="Une image, sans promesse trompeuse"
              description="La photo choisie s'affiche en aperçu. Elle n'est pas transmise depuis cet écran."
            >
              <div className="grid gap-5 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
                <div
                  className="flex aspect-[4/3] items-center justify-center border border-ink/15 bg-inset bg-cover bg-center"
                  style={previewImage ? { backgroundImage: `url(${previewImage})` } : undefined}
                  role={previewImage ? "img" : undefined}
                  aria-label={previewImage ? `Vue de ${draft.name || "la photo du plat"}` : undefined}
                >
                  {previewImage ? null : <ImageIcon className="h-8 w-8 text-ink-soft" />}
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="menu-item-image" className="block text-sm font-semibold text-ink">
                      Choisir une image
                    </label>
                    <input
                      id="menu-item-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImage}
                      className="block min-h-11 w-full cursor-pointer border border-border bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:min-h-9 file:rounded-pill file:border-0 file:bg-sage-pale file:px-3 file:text-sm file:font-semibold file:text-forest"
                    />
                    <p className="text-xs text-ink-soft">
                      {imageName
                        ? `${imageName} — aperçu, non enregistré.`
                        : "JPEG, PNG ou WebP, 2 Mo maximum."}
                    </p>
                    {imageError ? (
                      <p className="text-sm font-medium text-danger" role="alert">
                        {imageError}
                      </p>
                    ) : null}
                  </div>
                  <TextField
                    id="menu-item-image-path"
                    label="Référence photo (facultatif)"
                    value={draft.imagePath}
                    onChange={(event) => update("imagePath", event.target.value)}
                    placeholder="/images/plats/riz-poulet.webp"
                    hint="Photo principale. Référence utilisée par la carte ; aucun fichier n'est envoyé."
                  />
                  <div className="space-y-2">
                    <label htmlFor="menu-item-gallery-paths" className="block text-sm font-semibold text-ink">
                      Autres photos (facultatif)
                    </label>
                    <textarea
                      id="menu-item-gallery-paths"
                      value={(draft.galleryImagePaths ?? []).join("\n")}
                      onChange={(event) =>
                        update(
                          "galleryImagePaths",
                          event.target.value.split(/\r?\n/).map((path) => path.trim()).filter(Boolean),
                        )
                      }
                      rows={3}
                      placeholder={"/images/plats/riz-poulet-detail-1.webp\n/images/plats/riz-poulet-detail-2.webp"}
                      className="min-h-24 w-full resize-y border border-border bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                      aria-describedby="menu-item-gallery-hint"
                    />
                    <p id="menu-item-gallery-hint" className="text-xs text-ink-soft">
                      Une référence publique par ligne. Les anciennes fiches sans galerie restent compatibles.
                    </p>
                  </div>
                </div>
              </div>
            </LedgerSection>

            <LedgerSection
              index="03"
              eyebrow="Options"
              title="Les choix qui changent la ligne"
              description="Un groupe obligatoire impose son minimum. Le maximum ne peut pas dépasser le nombre de choix proposés."
              action={
                <Button type="button" variant="secondary" size="sm" onClick={addGroup}>
                  <PlusIcon className="h-4 w-4" />
                  Ajouter un groupe
                </Button>
              }
            >
              {errors.optionGroups ? (
                <p className="mb-4 border-l-4 border-danger bg-danger-surface px-3 py-2 text-sm font-medium text-danger-ink" role="alert">
                  {errors.optionGroups}
                </p>
              ) : null}

              {draft.optionGroups.length === 0 ? (
                <p className="border-l-2 border-border py-3 pl-4 text-sm text-ink-soft">
                  Aucune option. Le plat est ajouté tel quel à la commande.
                </p>
              ) : (
                <div className="space-y-6">
                  {draft.optionGroups.map((group, groupIndex) => (
                    <fieldset key={group.id} className="border-t border-border pt-4">
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <legend className="font-display text-xl text-ink">
                          Groupe {String(groupIndex + 1).padStart(2, "0")}
                        </legend>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeGroup(groupIndex)}
                        >
                          <XIcon className="h-4 w-4" />
                          Retirer le groupe
                        </Button>
                      </div>

                      <div className="mt-3 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <TextField
                          id={`option-group-${groupIndex}-label`}
                          label="Nom du groupe"
                          value={group.label}
                          onChange={(event) => updateGroup(groupIndex, { label: event.target.value })}
                          placeholder="Ex. : accompagnement, sauce, suppléments"
                        />
                        <label className="flex min-h-12 items-center gap-2 self-end text-sm font-semibold text-ink">
                          <input
                            type="checkbox"
                            checked={group.required}
                            onChange={(event) => toggleRequired(groupIndex, event.target.checked)}
                            className="h-4 w-4"
                          />
                          Obligatoire
                        </label>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <TextField
                          id={`option-group-${groupIndex}-min`}
                          label="Choix minimum"
                          type="number"
                          min={0}
                          step={1}
                          value={group.minSelections}
                          onChange={(event) =>
                            updateGroup(groupIndex, { minSelections: Number(event.target.value) })
                          }
                        />
                        <TextField
                          id={`option-group-${groupIndex}-max`}
                          label="Choix maximum"
                          type="number"
                          min={1}
                          step={1}
                          value={group.maxSelections}
                          onChange={(event) =>
                            updateGroup(groupIndex, { maxSelections: Number(event.target.value) })
                          }
                        />
                      </div>

                      <div className="mt-4 space-y-3">
                        <p className="eyebrow text-ink-soft">Choix proposés</p>
                        {group.choices.map((choice, choiceIndex) => (
                          <div
                            key={choice.id}
                            className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-end"
                          >
                            <TextField
                              id={`option-choice-${groupIndex}-${choiceIndex}-label`}
                              label="Libellé"
                              value={choice.label}
                              onChange={(event) =>
                                updateChoice(groupIndex, choiceIndex, { label: event.target.value })
                              }
                              placeholder="Ex. : attiéké"
                            />
                            <TextField
                              id={`option-choice-${groupIndex}-${choiceIndex}-price`}
                              label="Supplément (FCFA)"
                              type="number"
                              min={0}
                              step={1}
                              value={choice.priceDeltaCents}
                              onChange={(event) =>
                                updateChoice(groupIndex, choiceIndex, {
                                  priceDeltaCents: Number(event.target.value),
                                })
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeChoice(groupIndex, choiceIndex)}
                              aria-label={`Retirer le choix ${choice.label || choiceIndex + 1}`}
                            >
                              <XIcon className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => addChoice(groupIndex)}
                          disabled={group.choices.length >= maxChoicesPerGroup}
                        >
                          <PlusIcon className="h-4 w-4" />
                          Ajouter un choix
                        </Button>
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}
            </LedgerSection>
          </div>

          <aside className="space-y-8">
            <LedgerSection index="04" eyebrow="Vue client" title="Ce qui sera proposé">
              <div className="border border-border bg-surface p-4">
                <div
                  className="mb-3 aspect-[4/3] border border-ink/10 bg-inset bg-cover bg-center"
                  style={previewImage ? { backgroundImage: `url(${previewImage})` } : undefined}
                />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-display text-xl leading-tight text-ink">
                    {draft.name.trim() || "Nom du plat"}
                  </p>
                  <p className="font-display text-xl text-forest tabular-nums">
                    {draft.unitPriceCents > 0 ? formatXofAmount(draft.unitPriceCents) : "—"}
                  </p>
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  {selectedCategory?.name ?? "Catégorie à choisir"} ·{" "}
                  {formatPrepMinutes(draft.prepMinutes)}
                </p>
                {draft.description.trim() ? (
                  <p className="mt-2 text-sm text-ink-soft">{draft.description.trim()}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge tone="sage">
                    {item ? "Statut actuel : " : "Création : "}
                    {item?.availability === "INDISPONIBLE" ? "indisponible" : "disponible"}
                  </StatusBadge>
                  {selectedCategory && !selectedCategory.active ? (
                    <StatusBadge tone="danger">Catégorie fermée</StatusBadge>
                  ) : null}
                </div>
                {draft.optionGroups.length > 0 ? (
                  <dl className="mt-4 space-y-2 border-t border-border pt-3">
                    {draft.optionGroups.map((group, index) => (
                      <div key={group.id}>
                        <dt className="text-xs font-semibold text-ink">
                          {group.label.trim() || `Groupe ${index + 1}`}
                          <span className="ml-2 font-normal text-ink-soft">
                            {group.required ? "obligatoire" : "facultatif"} · {group.minSelections}–
                            {group.maxSelections}
                          </span>
                        </dt>
                        <dd className="text-xs text-ink-soft">
                          {group.choices
                            .map((choice) =>
                              choice.priceDeltaCents > 0
                                ? `${choice.label || "Sans nom"} +${choice.priceDeltaCents} F`
                                : choice.label || "Sans nom",
                            )
                            .join(" · ")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            </LedgerSection>

            <SignalStrip label="Historique préservé" tone="neutral">
              Modifier un prix ou une option ne change aucune commande passée : chaque ligne garde
              son nom, son prix et ses options au moment de la vente.
            </SignalStrip>
          </aside>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
          <p className="max-w-xl text-xs text-ink-soft">
            Les changements restent sur cet appareil. Aucun fichier, prix ou statut n&apos;est
            envoyé et aucune mise à jour n&apos;est déclenchée.
          </p>
          <Button type="submit" variant="terracotta" size="lg">
            {item ? "Enregistrer les corrections" : "Créer le plat"}
          </Button>
        </div>
      </form>
    </div>
  );
}
