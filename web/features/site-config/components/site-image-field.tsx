"use client";

import { useState } from "react";
import { useResolvedMenuImage } from "@/shared/hooks/use-resolved-menu-image";
import { saveLocalMenuImages } from "@/shared/utils/local-menu-images";

/**
 * Champ média du builder : chemin public ou fichier choisi sur l'appareil.
 * Le fichier est enregistré dans le stockage local d'images et seul son
 * chemin entre dans la configuration.
 */
export function SiteImageField({
  id,
  name,
  label,
  hint,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue: string;
}) {
  const [path, setPath] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { src } = useResolvedMenuImage(path);

  async function upload(file: File | undefined): Promise<void> {
    if (!file) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const saved = await saveLocalMenuImages([file]);
      setPath(saved[0] ?? "");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "La photo n'a pas pu être enregistrée.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={id}
          name={name}
          value={path}
          onChange={(event) => setPath(event.target.value)}
          placeholder="/images/photo.webp ou image de l'appareil"
          className="min-h-12 w-full rounded-xl border border-border bg-surface/90 px-4 py-3 text-sm text-ink transition-[border-color,box-shadow] duration-quick focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 focus:outline-none sm:w-auto sm:flex-1"
        />
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border border-ink px-4 text-sm font-semibold text-ink transition-colors hover:bg-inset">
          {busy ? "Enregistrement…" : "Choisir une photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {src ? (
        <span
          role="img"
          aria-label={`Aperçu de ${label}`}
          className="block h-24 w-40 rounded-lg border border-border bg-cover bg-center"
          style={{ backgroundImage: `url(${src})` }}
        />
      ) : null}
      {hint ? <p className="text-xs leading-5 text-ink-soft">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
