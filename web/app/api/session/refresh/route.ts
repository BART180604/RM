import { NextResponse } from "next/server";
import { apiMe, apiRefresh } from "@/features/identity/services/auth-api";
import {
  clearSessionCookies,
  readSessionCookie,
  refreshCookieName,
  setSessionCookies,
} from "@/shared/lib/session-cookies";

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/tableau-de-bord";
}

/**
 * Rafraîchit la session avant rendu. En cas d'échec, les cookies sont
 * effacés et l'utilisateur repart de la connexion : jamais de boucle.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const refreshToken = await readSessionCookie(refreshCookieName);

  if (refreshToken) {
    const result = await apiRefresh(refreshToken);
    if (result.ok && (await apiMe(result.tokens.accessToken))) {
      await setSessionCookies(result.tokens);
      const target = new URL(next, request.url);
      target.searchParams.set("session", "refresh");
      return NextResponse.redirect(target);
    }
  }

  await clearSessionCookies();
  return NextResponse.redirect(new URL("/connexion", request.url));
}
