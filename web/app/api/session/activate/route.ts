import { NextResponse } from "next/server";
import { apiAcceptInvitation } from "@/features/identity/services/auth-api";
import { setSessionCookies } from "@/shared/lib/session-cookies";

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json().catch(() => null)) as {
    token?: unknown;
    password?: unknown;
  } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!token || password.length < 12) {
    return NextResponse.json(
      { message: "Le lien et un mot de passe de 12 caractères minimum sont requis." },
      { status: 400 },
    );
  }

  const result = await apiAcceptInvitation({ token, password });
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  await setSessionCookies(result.tokens);
  return NextResponse.json({ ok: true });
}
