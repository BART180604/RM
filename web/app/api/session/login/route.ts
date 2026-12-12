import { NextResponse } from "next/server";
import { apiLogin } from "@/features/identity/services/auth-api";
import { setSessionCookies } from "@/shared/lib/session-cookies";

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ message: "Renseignez l'e-mail et le mot de passe." }, { status: 400 });
  }

  const result = await apiLogin({ email, password });
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  await setSessionCookies(result.tokens);
  return NextResponse.json({ ok: true });
}
