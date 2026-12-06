"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalMenu } from "../hooks/use-local-menu";
import { saveMenuCategories, saveMenuCategory } from "../services/local-menu";
import {
  closeCategory,
  createCategory,
  hasErrors,
  reopenCategory,
  reorderCategory,
  sortCategories,
  updateCategory,
  validateCategoryDraft,
  type CategoryErrors,
} from "../services/menu-rules";
import type { CatalogCategory } from "../types/catalog.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { formatDate } from "@/shared/utils/formatDate";
import {
  AlertIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  PencilIcon,
  PlusIcon,
} from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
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

export function MenuCategories() {
  const menu = useLocalMenu();
  const sorted = useMemo(() => sortCategories(menu.categories), [menu.categories]);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<CategoryErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNote, setEditNote] = useState("");
  const [closingId, setClosingId] = useState<string | null>(null);
  const [closeReason, setCloseReason] = useState("");

  function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const draft = { name, note };
    const nextErrors = validateCategoryDraft(draft, menu.categories);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }
    try {
      const category = createCategory(draft, {
        id: localId("CAT-LOCAL"),
        createdAt: new Date().toISOString(),
        existing: menu.categories,
        menuId: menu.activeMenuId,
      });
      saveMenuCategory(category);
      recordActivity({
        actor: "Propriétaire",
        action: "Catégorie créée",
        targetType: "CATALOGUE",
        targetId: category.id,
        detail: category.name,
      });
      setName("");
      setNote("");
      setFeedback("Catégorie ajoutée sur cet appareil.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La catégorie n'a pas pu être créée.");
    }
  }

  function startEdit(category: CatalogCategory) {
    setEditingId(category.id);
    setEditName(category.name);
    setEditNote(category.note);
    setError("");
    setFeedback("");
  }

  function saveEdit(event: FormEvent<HTMLFormElement>, category: CatalogCategory) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const nextErrors = validateCategoryDraft({ name: editName, note: editNote }, menu.categories, category.id);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }
    try {
      const updated = updateCategory(category, { name: editName, note: editNote }, menu.categories);
      saveMenuCategory(updated);
      recordActivity({
        actor: "Propriétaire",
        action: "Catégorie modifiée",
        targetType: "CATALOGUE",
        targetId: category.id,
        detail: updated.name,
      });
      setEditingId(null);
      setFeedback("Catégorie corrigée sans toucher aux plats.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La catégorie n'a pas pu être corrigée.");
    }
  }

  function move(category: CatalogCategory, direction: "up" | "down") {
    setError("");
    setFeedback("");
    try {
      const updated = reorderCategory(menu.categories, category.id, direction);
      saveMenuCategories(updated);
      recordActivity({
        actor: "Propriétaire",
        action: "Ordre des catégories modifié",
        targetType: "CATALOGUE",
        targetId: category.id,
        detail: `${category.name} — ${direction === "up" ? "montée" : "descendue"}.`,
      });
      setFeedback("Ordre des catégories enregistré ici.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L'ordre n'a pas pu être modifié.");
    }
  }

  function submitClose(event: FormEvent<HTMLFormElement>, category: CatalogCategory) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      const updated = closeCategory(menu.categories, menu.items, category.id, {
        at: new Date().toISOString(),
        reason: closeReason,
        author: "Propriétaire",
      });
      saveMenuCategories(updated);
      recordActivity({
        actor: "Propriétaire",
        action: "Catégorie fermée",
        targetType: "CATALOGUE",
        targetId: category.id,
        detail: `${category.name} · ${closeReason.trim()}`,
      });
      setClosingId(null);
      setCloseReason("");
      setFeedback("Catégorie fermée. Aucun plat n'a été supprimé.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La catégorie n'a pas pu être fermée.");
    }
  }

  function reopen(category: CatalogCategory) {
    if (!window.confirm(`Réouvrir la catégorie « ${category.name} » ?`)) {
      return;
    }
    setError("");
    setFeedback("");
    try {
      const updated = reopenCategory(menu.categories, category.id);
      saveMenuCategories(updated);
      recordActivity({
        actor: "Propriétaire",
        action: "Catégorie réouverte",
        targetType: "CATALOGUE",
        targetId: category.id,
        detail: category.name,
      });
      setFeedback("Catégorie réouverte. L'historique de fermeture est conservé.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La catégorie n'a pas pu être réouverte.");
    }
  }

  const openCount = menu.categories.filter((category) => category.active).length;
  const activeMenuName = menu.menus.find((entry) => entry.id === menu.activeMenuId)?.name ?? "Carte";

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>
            {activeMenuName} · Catégories · MENU-03
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            L&apos;ordre de la carte se décide, il ne s&apos;efface pas.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Créez, renommez, réordonnez et fermez des catégories. Une fermeture garde son motif et
            son historique ; aucun plat n&apos;est supprimé.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
            <DemoNote />
            <span className="text-xs text-ink-soft">
              {openCount} catégorie{openCount > 1 ? "s" : ""} ouverte{openCount > 1 ? "s" : ""} sur{" "}
              {menu.categories.length}.
            </span>
          </div>
        </div>
        <Link
          href="/menu"
          className="page-reveal__item inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          style={{ animationDelay: "300ms" }}
        >
          Retour à la carte
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">L&apos;opération n&apos;est pas enregistrée.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}
      {feedback ? (
        <p className="border-l-4 border-success bg-sage-pale px-4 py-3 text-sm font-medium text-forest" role="status">
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Nouvelle catégorie"
            title="Ajouter une famille de plats"
            description="Le nom doit être unique. La catégorie s'ouvre immédiatement et apparaît en fin de carte."
          >
            <form onSubmit={addCategory} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
              <TextField
                id="new-category-name"
                label="Nom"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
                error={errors.name}
                placeholder="Ex. : Grillades"
                required
              />
              <TextField
                id="new-category-note"
                label="Note (facultatif)"
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setErrors((current) => ({ ...current, note: undefined }));
                }}
                error={errors.note}
                placeholder="Ex. : service du soir"
              />
              <Button type="submit" variant="terracotta">
                <PlusIcon className="h-4 w-4" />
                Ajouter
              </Button>
            </form>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Ordre et état"
            title="Les catégories de la carte"
            description="Les flèches changent l'ordre d'affichage. Une catégorie fermée reste listée pour mémoire."
          >
            <div>
              {sorted.map((category, index) => {
                const categoryItems = menu.items.filter((item) => item.categoryId === category.id);
                const availableItems = categoryItems.filter(
                  (item) => item.availability === "DISPONIBLE",
                );
                const lastClosure = category.closures[category.closures.length - 1];
                const editing = editingId === category.id;
                return (
                  <article
                    key={category.id}
                    className="grid gap-4 border-b border-border/70 py-5 last:border-b-0 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]"
                  >
                    <p className="font-display text-3xl leading-none text-brand tabular-nums">
                      {String(category.position).padStart(2, "0")}
                    </p>
                    <div className="min-w-0">
                      {editing ? (
                        <form
                          onSubmit={(event) => saveEdit(event, category)}
                          className="space-y-3 border-l-2 border-brand pl-4"
                        >
                          <TextField
                            id={`category-${category.id}-name`}
                            label="Nom"
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            error={errors.name}
                            autoFocus
                          />
                          <TextField
                            id={`category-${category.id}-note`}
                            label="Note"
                            value={editNote}
                            onChange={(event) => setEditNote(event.target.value)}
                            error={errors.note}
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button type="submit" size="sm" variant="primary">
                              Enregistrer
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => setEditingId(null)}
                            >
                              Annuler
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-2xl leading-tight text-ink">{category.name}</h3>
                            <StatusBadge tone={category.active ? "success" : "danger"}>
                              {category.active ? "Ouverte" : "Fermée"}
                            </StatusBadge>
                            {category.origin === "demo" ? (
                              <StatusBadge tone="lavender">Exemple</StatusBadge>
                            ) : null}
                          </div>
                          {category.note ? (
                            <p className="mt-1 text-sm text-ink-soft">{category.note}</p>
                          ) : null}
                          <p className="mt-2 text-xs text-ink-soft">
                            {categoryItems.length} plat{categoryItems.length > 1 ? "s" : ""} ·{" "}
                            {availableItems.length} disponible{availableItems.length > 1 ? "s" : ""}
                            {lastClosure
                              ? ` · dernière fermeture le ${formatDate(lastClosure.at)}`
                              : ""}
                          </p>
                          {lastClosure ? (
                            <p className="mt-1 text-xs text-danger-ink">
                              Motif de fermeture : {lastClosure.reason}
                            </p>
                          ) : null}
                        </>
                      )}

                      {closingId === category.id ? (
                        <form
                          onSubmit={(event) => submitClose(event, category)}
                          className="mt-3 space-y-3 border-l-2 border-warning bg-warning-surface/40 p-3"
                        >
                          <p className="text-sm font-semibold text-warning-ink">
                            Fermer « {category.name} » exige un motif. Aucun plat ne sera supprimé.
                          </p>
                          <TextField
                            id={`category-${category.id}-close-reason`}
                            label="Motif de fermeture"
                            value={closeReason}
                            onChange={(event) => setCloseReason(event.target.value)}
                            placeholder="Ex. : produits indisponibles ce mois-ci"
                            autoFocus
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button type="submit" size="sm" variant="primary">
                              Confirmer la fermeture
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setClosingId(null);
                                setCloseReason("");
                                setError("");
                              }}
                            >
                              Annuler
                            </Button>
                          </div>
                        </form>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => move(category, "up")}
                          disabled={index === 0}
                          aria-label={`Monter la catégorie ${category.name}`}
                        >
                          <ArrowUpIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => move(category, "down")}
                          disabled={index === sorted.length - 1}
                          aria-label={`Descendre la catégorie ${category.name}`}
                        >
                          <ArrowDownIcon className="h-4 w-4" />
                        </Button>
                      </div>
                      {!editing ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(category)}
                        >
                          <PencilIcon className="h-4 w-4" />
                          Modifier
                        </Button>
                      ) : null}
                      {category.active ? (
                        closingId === category.id ? null : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setClosingId(category.id);
                              setCloseReason("");
                              setError("");
                            }}
                          >
                            Fermer
                          </Button>
                        )
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => reopen(category)}
                        >
                          Réouvrir
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Repères" title="Structure de la carte">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure value={String(menu.categories.length)} label="Catégories" />
              <LedgerFigure value={String(openCount)} label="Ouvertes" tone="success" />
              <LedgerFigure
                value={String(menu.categories.length - openCount)}
                label="Fermées"
                note="Conservées avec motif."
                tone="danger"
              />
            </div>
          </LedgerSection>

          <SignalStrip label="Fermeture contrôlée" tone="warning">
            Une catégorie ne se ferme que si ses plats ne sont plus disponibles. Il faut d&apos;abord
            les rendre indisponibles ou les déplacer.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
