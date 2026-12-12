import { NextResponse } from "next/server";
import { apiLogout } from "@/features/identity/services/auth-api";
import {
  clearSessionCookies,
  readSessionCookie,
  refreshCookieName,
} from "@/shared/lib/session-cookies";

export async function POST(): Promise<NextResponse> {
  const refreshToken = await readSessionCookie(refreshCookieName);
  if (refreshToken) {
    await apiLogout(refreshToken);
  }
  await clearSessionCookies();
  return NextResponse.json({ ok: true });
}
