/**
 * Client de l'API d'identité, exécuté uniquement côté serveur web.
 * Les jetons ne quittent jamais ce processus : ils sont posés en cookies
 * httpOnly par les routes de session.
 */
const apiUrl =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000";

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; status: number; message: string };

async function postAuth(
  path: string,
  body: unknown,
  unauthorizedMessage = "E-mail ou mot de passe incorrect.",
): Promise<AuthResult> {
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (response.ok) {
      const data = (await response.json()) as {
        accessToken?: unknown;
        refreshToken?: unknown;
      };
      if (typeof data.accessToken === "string" && typeof data.refreshToken === "string") {
        return { ok: true, tokens: { accessToken: data.accessToken, refreshToken: data.refreshToken } };
      }
      return { ok: false, status: 502, message: "Réponse inattendue du service." };
    }
    if (response.status === 401) {
      return { ok: false, status: 401, message: unauthorizedMessage };
    }
    if (response.status === 409) {
      return { ok: false, status: 409, message: "Un compte utilise déjà cette adresse e-mail." };
    }
    if (response.status === 400) {
      return { ok: false, status: 400, message: "Vérifiez les informations saisies." };
    }
    return { ok: false, status: response.status, message: "Le service n'a pas pu répondre. Réessayez." };
  } catch {
    return {
      ok: false,
      status: 503,
      message: "Le service ne répond pas pour l'instant. Réessayez dans un instant.",
    };
  }
}

export function apiLogin(input: { email: string; password: string }): Promise<AuthResult> {
  return postAuth("/auth/login", input);
}

export function apiRegister(input: {
  restaurantName: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  return postAuth("/auth/register", input);
}

export function apiAcceptInvitation(input: {
  token: string;
  password: string;
}): Promise<AuthResult> {
  return postAuth(
    "/auth/invitations/accept",
    input,
    "Ce lien d'activation est invalide ou expiré.",
  );
}

export function apiRefresh(refreshToken: string): Promise<AuthResult> {
  return postAuth("/auth/refresh", { refreshToken });
}

export async function apiLogout(refreshToken: string): Promise<void> {
  try {
    await fetch(`${apiUrl}/auth/logout`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
  } catch {
    // La session locale est effacée même si le service ne répond pas.
  }
}

export type ApiSession = {
  userId: string;
  email: string | null;
  tenantId: string;
  establishmentId: string | null;
  roles: readonly string[];
  tenantName: string | null;
  tenantSlug: string | null;
};

export async function apiMe(accessToken: string): Promise<ApiSession | null> {
  try {
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: { authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      userId?: unknown;
      email?: unknown;
      membership?: {
        tenantId?: unknown;
        establishmentId?: unknown;
        roles?: unknown;
        tenantName?: unknown;
        tenantSlug?: unknown;
      };
    };
    const membership = data.membership;
    if (typeof data.userId !== "string" || typeof membership?.tenantId !== "string") {
      return null;
    }
    return {
      userId: data.userId,
      email: typeof data.email === "string" ? data.email : null,
      tenantId: membership.tenantId,
      establishmentId:
        typeof membership.establishmentId === "string" ? membership.establishmentId : null,
      roles: Array.isArray(membership.roles)
        ? membership.roles.filter((role): role is string => typeof role === "string")
        : [],
      tenantName: typeof membership.tenantName === "string" ? membership.tenantName : null,
      tenantSlug: typeof membership.tenantSlug === "string" ? membership.tenantSlug : null,
    };
  } catch {
    return null;
  }
}
