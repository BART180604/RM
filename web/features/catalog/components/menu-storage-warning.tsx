"use client";

import { useState } from "react";
import {
  activeMenuStorageKey,
  menuCardsStorageKey,
  menuCategoriesStorageKey,
  menuItemsStorageKey,
} from "../services/local-menu";

const storageKeys = [
  activeMenuStorageKey,
  menuCardsStorageKey,
  menuCategoriesStorageKey,
  menuItemsStorageKey,
] as const;

export function MenuStorageWarning({ issues }: { issues: string[] }) {
  const [backupError, setBackupError] = useState("");

  if (issues.length === 0) {
    return null;
  }

  function downloadBackup() {
    setBackupError("");
    try {
      const backup = Object.fromEntries(
        storageKeys.map((key) => [key, window.localStorage.getItem(key)]),
      );
      const file = new Blob([JSON.stringify({ createdAt: new Date().toISOString(), backup }, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `restaumanager-menu-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setBackupError(
        error instanceof Error ? error.message : "La sauvegarde locale n'a pas pu être téléchargée.",
      );
    }
  }

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 border-l-4 border-danger bg-danger-surface px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="font-semibold text-danger-ink">Certaines données locales du menu sont illisibles.</p>
        <p className="mt-1 text-sm text-ink">
          Éléments concernés : {issues.join(", ")}. Les données originales sont conservées et les
          écritures correspondantes sont bloquées. Téléchargez une sauvegarde avant toute correction.
        </p>
        {backupError ? (
          <p role="status" className="mt-2 text-sm font-medium text-danger-ink">
            La sauvegarde n&apos;a pas été créée : {backupError}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={downloadBackup}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border border-danger-ink px-4 text-sm font-semibold text-danger-ink transition-colors hover:bg-white/50"
      >
        Télécharger une sauvegarde
      </button>
    </div>
  );
}
