import { apiMe, type ApiSession } from "./auth-api";

/**
 * Lecture de session à partir d'un jeton brut, utilisable dans le proxy
 * (sans `next/headers`).
 */
export async function readWebSessionFromToken(
  accessToken: string | null,
): Promise<ApiSession | null> {
  if (!accessToken) {
    return null;
  }
  return apiMe(accessToken);
}
