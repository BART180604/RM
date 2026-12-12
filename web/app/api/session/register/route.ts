import { NextResponse } from "next/server";
import { apiRegister } from "@/features/identity/services/auth-api";
import { setSessionCookies } from "@/shared/lib/session-cookies";

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json().catch(() => null)) as {
    restaurantName?: unknown;
    email?: unknown;
    password?: unknown;
  } | null;
  const restaurantName =
    typeof body?.restaurantName === "string" ? body.restaurantName.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!restaurantName || !email || password.length < 12) {
    return NextResponse.json({ message: "Vérifiez les informations saisies." }, { status: 400 });
  }

  const result = await apiRegister({ restaurantName, email, password });
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  await setSessionCookies(result.tokens);
  return NextResponse.json({ ok: true });
}
