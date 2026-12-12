import {
  accessCookieName,
  readSessionCookie,
} from "@/shared/lib/session-cookies";
import { apiMe, type ApiSession } from "./auth-api";

/** Session web lue côté serveur à partir du cookie httpOnly. */
export async function readWebSession(): Promise<ApiSession | null> {
  const accessToken = await readSessionCookie(accessCookieName);
  if (!accessToken) {
    return null;
  }
  return apiMe(accessToken);
}

