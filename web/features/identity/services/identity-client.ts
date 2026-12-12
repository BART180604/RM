const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type RegisterAccountInput = {
  restaurantName: string;
  email: string;
  password: string;
};

export type RegisterAccountResult = { ok: true } | { ok: false; message: string };

/**
 * Inscription auprès de l'API d'identité.
 * Les jetons renvoyés ne sont volontairement pas conservés : aucune session
 * web sûre (cookie httpOnly via le serveur) n'existe encore.
 */
export async function registerAccount(
  input: RegisterAccountInput,
): Promise<RegisterAccountResult> {
  try {
    const response = await fetch(`${apiUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) {
      return { ok: true };
    }
    if (response.status === 409) {
      return { ok: false, message: "Un compte utilise déjà cette adresse e-mail." };
    }
    if (response.status === 400) {
      return {
        ok: false,
        message: "Vérifiez les informations saisies (mot de passe : 12 caractères minimum).",
      };
    }
    return { ok: false, message: "Le compte n'a pas pu être créé. Réessayez." };
  } catch {
    return {
      ok: false,
      message: "Le service est injoignable. Vérifiez la connexion puis réessayez.",
    };
  }
}
