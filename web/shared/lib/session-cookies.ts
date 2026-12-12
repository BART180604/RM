import { cookies } from "next/headers";
import { accessCookieName, refreshCookieName } from "./session-constants";

export { accessCookieName, refreshCookieName };

const accessMaxAge = 15 * 60;
const refreshMaxAge = 7 * 24 * 3600;

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Cookies httpOnly : aucun jeton n'est lisible par le JavaScript du navigateur. */
export async function setSessionCookies(tokens: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  const store = await cookies();
  store.set(accessCookieName, tokens.accessToken, cookieOptions(accessMaxAge));
  store.set(refreshCookieName, tokens.refreshToken, cookieOptions(refreshMaxAge));
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(accessCookieName);
  store.delete(refreshCookieName);
}

export async function readSessionCookie(name: string): Promise<string | null> {
  const store = await cookies();
  return store.get(name)?.value ?? null;
}
