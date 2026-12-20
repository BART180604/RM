import type { PublicReservationInput } from "../types/reservation.types";

const apiUrl =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000";

/**
 * Appel serveur à l'API publique du restaurant. Aucun jeton n'est manipulé
 * côté navigateur : la page de réservation reste anonyme.
 */
export async function createPublicReservation(
  slug: string,
  input: PublicReservationInput,
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  try {
    const response = await fetch(
      `${apiUrl}/site/public/${encodeURIComponent(slug)}/reservations`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        cache: "no-store",
      },
    );
    const data = (await response.json().catch(() => null)) as
      | { id?: unknown; message?: unknown; error?: { message?: unknown } }
      | null;
    if (!response.ok) {
      const message =
        (typeof data?.error?.message === "string" && data.error.message) ||
        (typeof data?.message === "string" && data.message) ||
        "La réservation n'a pas pu être enregistrée.";
      return { ok: false, message };
    }
    return { ok: true, id: typeof data?.id === "string" ? data.id : "" };
  } catch {
    return {
      ok: false,
      message: "Le service ne répond pas pour l'instant. Réessayez dans un instant.",
    };
  }
}
