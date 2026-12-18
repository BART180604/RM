export type SessionActionResult = { ok: true } | { ok: false; message: string };

async function post(path: string, body: unknown): Promise<SessionActionResult> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) {
      return { ok: true };
    }
    const data = (await response.json().catch(() => null)) as { message?: unknown } | null;
    return {
      ok: false,
      message:
        typeof data?.message === "string"
          ? data.message
          : "L'opération n'a pas pu aboutir.",
    };
  } catch {
    return {
      ok: false,
      message: "Le service ne répond pas pour l'instant. Réessayez dans un instant.",
    };
  }
}

export function loginSession(input: { email: string; password: string }): Promise<SessionActionResult> {
  return post("/api/session/login", input);
}

export function registerSession(input: {
  restaurantName: string;
  email: string;
  password: string;
}): Promise<SessionActionResult> {
  return post("/api/session/register", input);
}

export function activateSession(input: {
  token: string;
  password: string;
}): Promise<SessionActionResult> {
  return post("/api/session/activate", input);
}

export async function logoutSession(): Promise<void> {
  try {
    await fetch("/api/session/logout", { method: "POST" });
  } catch {
    // La navigation vers la connexion reste possible.
  }
}
