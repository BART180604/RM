"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { useResolvedMenuImage } from "../hooks/use-resolved-menu-image";
import { assertMenuItemCapacity, saveMenuItem } from "../services/local-menu";
import {
  isLocalMenuImagePath,
  saveLocalMenuImages,
} from "@/shared/utils/local-menu-images";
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
import { MenuStorageWarning } from "./menu-storage-warning";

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

const maxPhotosPerDish = 6;
const maxPhotoSizeBytes = 2_000_000;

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
  const itemMenuId = item
    ? menu.allCategories.find((category) => category.id === item.categoryId)?.menuId
    : undefined;
  const formMenuId = itemMenuId ?? menu.activeMenuId;
  const formMenuName = menu.menus.find((entry) => entry.id === formMenuId)?.name ?? "Carte";
  const categoriesForForm = menu.allCategories.filter((category) => category.menuId === formMenuId);
  const categoryIdsForForm = new Set(categoriesForForm.map((category) => category.id));
  const itemsForForm = menu.allItems.filter((entry) => categoryIdsForForm.has(entry.categoryId));
  const defaultCategoryId = categoriesForForm.find((category) => category.active)?.id ?? "";
  const [draft, setDraft] = useState<CatalogItemDraft>(() =>
    item
      ? menuItemToDraft(item)
      : {
          ...emptyDraft,
          categoryId: defaultCategoryId,
        },
  );
  const [errors, setErrors] = useState<MenuErrors>({});
  const [error, setError] = useState("");
  const [selectedImages, setSelectedImages] = useState<Array<{ file: File; previewUrl: string }>>([]);
  const [imageError, setImageError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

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
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) {
      return;
    }
    const existingPaths = new Set(
      [draft.imagePath, ...(draft.galleryImagePaths ?? [])].map((path) => path.trim()).filter(Boolean),
    );
    if (existingPaths.size + selectedImages.length + files.length > maxPhotosPerDish) {
      setImageError(`Une fiche peut contenir ${maxPhotosPerDish} photos au maximum.`);
      return;
    }
    const invalidType = files.find((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type));
    if (invalidType) {
      setImageError("Choisissez des fichiers JPEG, PNG ou WebP.");
      return;
    }
    const oversized = files.find((file) => file.size > maxPhotoSizeBytes);
    if (oversized) {
      setImageError("Chaque photo doit peser au maximum 2 Mo.");
      return;
    }

    setImageError("");
    const nextImages = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return { file, previewUrl };
    });
    setSelectedImages((current) => [...current, ...nextImages]);
  }

  function removeSelectedImage(previewUrl: string) {
    URL.revokeObjectURL(previewUrl);
    previewUrls.current.delete(previewUrl);
    setSelectedImages((current) => current.filter((entry) => entry.previewUrl !== previewUrl));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) {
      return;
    }
    setError("");
    const submittedDraft = {
      ...draft,
      categoryId: draft.categoryId || defaultCategoryId,
    };
    const nextErrors = validateMenuDraft(submittedDraft, categoriesForForm, itemsForForm, item?.id);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setError("Corrigez les champs signalés avant d'enregistrer.");
      return;
    }

    setIsSaving(true);
    try {
      const savedId = item?.id ?? localId("PLAT-LOCAL");
      assertMenuItemCapacity(savedId);
      const uploadedPaths = await saveLocalMenuImages(selectedImages.map(({ file }) => file));
      const currentPhotoPaths = [draft.imagePath, ...(draft.galleryImagePaths ?? [])]
        .map((path) => path.trim())
        .filter(Boolean);
      const savedDraft: CatalogItemDraft = {
        ...submittedDraft,
        imagePath: currentPhotoPaths.length === 0 && uploadedPaths.length > 0
          ? uploadedPaths[0]
          : submittedDraft.imagePath,
        galleryImagePaths: [
          ...(submittedDraft.galleryImagePaths ?? []),
          ...(currentPhotoPaths.length === 0 ? uploadedPaths.slice(1) : uploadedPaths),
        ],
      };
      const saved = item
        ? updateMenuItem(item, savedDraft, {
            categories: categoriesForForm,
            existing: itemsForForm,
            updatedAt: new Date().toISOString(),
          })
        : createMenuItem(savedDraft, {
            id: savedId,
            createdAt: new Date().toISOString(),
            categories: categoriesForForm,
            existing: itemsForForm,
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
    } finally {
      setIsSaving(false);
    }
  }

  const categoryOptions = categoriesForForm.map((category) => ({
    value: category.id,
    label: category.active ? category.name : `${category.name} (fermée)`,
  }));
  const categoryId = draft.categoryId || defaultCategoryId;
  const selectedCategory = categoriesForForm.find((category) => category.id === categoryId);
  const previewImage =
    draft.imagePath || draft.galleryImagePaths?.[0] || selectedImages[0]?.previewUrl || "";
  const resolvedPreviewImage = useResolvedMenuImage(previewImage);
  const savedLocalPhotos = [...new Set([draft.imagePath, ...(draft.galleryImagePaths ?? [])])]
    .filter(isLocalMenuImagePath);
  const savedPhotoCount = new Set(
    [draft.imagePath, ...(draft.galleryImagePaths ?? [])].map((path) => path.trim()).filter(Boolean),
  ).size;

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>
            {formMenuName} · Fiche plat
          </p>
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

      <MenuStorageWarning issues={menu.storageIssues} />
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
                  value={categoryId}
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
              eyebrow="Photos"
              title="Plusieurs vues du plat"
              description="Les fichiers sont conservés dans le stockage local de ce navigateur, sans être envoyés à un serveur."
            >
              <div className="grid gap-5 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
                <div
                  className="flex aspect-[4/3] items-center justify-center border border-ink/15 bg-inset bg-cover bg-center"
                  style={resolvedPreviewImage.src ? { backgroundImage: `url(${resolvedPreviewImage.src})` } : undefined}
                  role={previewImage ? "img" : undefined}
                  aria-label={
                    previewImage
                      ? resolvedPreviewImage.error
                        ? "Photo indisponible sur cet appareil"
                        : `Vue de ${draft.name || "la photo du plat"}`
                      : undefined
                  }
                >
                  {resolvedPreviewImage.src ? null : <ImageIcon className="h-8 w-8 text-ink-soft" />}
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="menu-item-images" className="block text-sm font-semibold text-ink">
                      Ajouter des fichiers photo
                    </label>
                    <p className="text-xs text-ink-soft">
                      {savedPhotoCount} référence{savedPhotoCount === 1 ? "" : "s"} existante
                      {savedPhotoCount === 1 ? "" : "s"} · {selectedImages.length} nouveau
                      {selectedImages.length === 1 ? " fichier" : "x fichiers"} sélectionné
                      {selectedImages.length === 1 ? "" : "s"}.
                    </p>
                    <input
                      id="menu-item-images"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={savedPhotoCount + selectedImages.length >= maxPhotosPerDish}
                      onChange={handleImage}
                      className="block min-h-11 w-full cursor-pointer border border-border bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:min-h-9 file:rounded-pill file:border-0 file:bg-sage-pale file:px-3 file:text-sm file:font-semibold file:text-forest"
                    />
                    <p className="text-xs text-ink-soft">
                      Jusqu&apos;à {maxPhotosPerDish} photos par plat, 2 Mo chacune. Une image principale est choisie automatiquement si aucune référence principale n&apos;est indiquée.
                    </p>
                    {imageError ? (
                      <p className="text-sm font-medium text-danger" role="alert">
                        {imageError}
                      </p>
                    ) : null}
                    {selectedImages.length > 0 ? (
                      <ul className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                        {selectedImages.map(({ file, previewUrl }) => (
                          <li key={previewUrl} className="relative min-w-0">
                            <div
                              className="aspect-[4/3] border border-ink/15 bg-inset bg-cover bg-center"
                              style={{ backgroundImage: `url(${previewUrl})` }}
                              role="img"
                              aria-label={`Aperçu de ${file.name}`}
                            />
                            <p className="mt-1 truncate text-xs text-ink-soft">{file.name}</p>
                            <button
                              type="button"
                              onClick={() => removeSelectedImage(previewUrl)}
                              className="mt-1 min-h-9 text-xs font-semibold text-danger-ink underline underline-offset-2"
                            >
                              Retirer
                              <span className="sr-only"> {file.name}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <TextField
                    id="menu-item-image-path"
                    label="Référence photo principale (facultatif)"
                    value={isLocalMenuImagePath(draft.imagePath) ? "" : draft.imagePath}
                    onChange={(event) => update("imagePath", event.target.value)}
                    placeholder="/images/plats/riz-poulet.webp"
                    hint={
                      isLocalMenuImagePath(draft.imagePath)
                        ? "La photo principale est enregistrée localement. Une référence publique peut la remplacer."
                        : "Référence facultative qui garde la priorité pour la photo principale."
                    }
                  />
                  {savedLocalPhotos.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-ink">Photos conservées sur cet appareil</p>
                      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {savedLocalPhotos.map((path, index) => (
                          <li key={path} className="min-w-0">
                            <SavedPhotoPreview path={path} index={index} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <div className="space-y-2">
                    <label htmlFor="menu-item-gallery-paths" className="block text-sm font-semibold text-ink">
                      Autres photos (facultatif)
                    </label>
                    <textarea
                      id="menu-item-gallery-paths"
                      value={(draft.galleryImagePaths ?? [])
                        .filter((path) => !isLocalMenuImagePath(path))
                        .join("\n")}
                      onChange={(event) =>
                        update(
                          "galleryImagePaths",
                          [
                            ...(draft.galleryImagePaths ?? []).filter(isLocalMenuImagePath),
                            ...event.target.value.split(/\r?\n/).map((path) => path.trim()).filter(Boolean),
                          ],
                        )
                      }
                      rows={3}
                      placeholder={"/images/plats/riz-poulet-detail-1.webp\n/images/plats/riz-poulet-detail-2.webp"}
                      className="min-h-24 w-full resize-y border border-border bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                      aria-describedby="menu-item-gallery-hint"
                    />
                    <p id="menu-item-gallery-hint" className="text-xs text-ink-soft">
                      Une référence publique par ligne. Les anciennes fiches restent compatibles.
                    </p>
                  </div>
                </div>
              </div>
            </LedgerSection>

            <LedgerSection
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
                          Groupe d&apos;options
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
            <LedgerSection eyebrow="Vue client" title="Ce qui sera proposé">
              <div className="border border-border bg-surface p-4">
                <div
                  className="mb-3 aspect-[4/3] border border-ink/10 bg-inset bg-cover bg-center"
                  style={resolvedPreviewImage.src ? { backgroundImage: `url(${resolvedPreviewImage.src})` } : undefined}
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
            Les changements restent sur cet appareil. Les photos ne sont pas envoyées et aucune
            mise à jour n&apos;est déclenchée.
          </p>
          <Button type="submit" variant="terracotta" size="lg" disabled={isSaving}>
            {isSaving ? "Enregistrement…" : item ? "Enregistrer les corrections" : "Créer le plat"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function SavedPhotoPreview({ path, index }: { path: string; index: number }) {
  const { src, error } = useResolvedMenuImage(path);
  return (
    <div
      className="flex aspect-[4/3] items-center justify-center border border-ink/15 bg-inset bg-cover bg-center"
      style={src ? { backgroundImage: `url(${src})` } : undefined}
      role="img"
      aria-label={`Photo locale ${index + 1}${error ? ", indisponible sur cet appareil" : ""}`}
    >
      {!src ? (
        <span className="px-2 text-center text-xs text-ink-soft">
          {error ? "Photo indisponible" : "Chargement…"}
        </span>
      ) : null}
    </div>
  );
}
