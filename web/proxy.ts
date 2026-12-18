import { NextResponse, type NextRequest } from "next/server";
import { canManageTenant } from "@/features/identity/services/session-rules";
import { readWebSessionFromToken } from "@/features/identity/services/session-token";
import { accessCookieName, refreshCookieName } from "@/shared/lib/session-constants";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

/**
 * Deux rôles avant le rendu :
 * 1. garder l'aperçu privé (vraie redirection 307 vers la connexion) ;
 * 2. exposer le chemin courant au layout privé via `x-pathname`, pour le
 *    rafraîchissement de session.
 *
 * La résolution par host (sous-domaines, domaines personnalisés) s'ajoutera ici.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  const preview = /^\/r\/([^/]+)\/apercu(?:\/.*)?$/.exec(pathname);
  if (preview) {
    const tenant = await resolveTenantBySlug(decodeURIComponent(preview[1]));
    if (tenant) {
      const session = await readWebSessionFromToken(
        request.cookies.get(accessCookieName)?.value ?? null,
      );
      if (!canManageTenant(session, tenant.tenantId)) {
        const url = request.nextUrl.clone();
        url.pathname = "/connexion";
        url.search = `?suite=${encodeURIComponent(pathname)}`;
        return NextResponse.redirect(url);
      }
    }
  }

  // Garde rapide des routes privées : un visiteur anonyme est redirigé
  // avant tout rendu. La validité du jeton est vérifiée ensuite par le layout.
  const publicPrefixes = [
    "/r/",
    "/connexion",
    "/inscription",
    "/activation",
    "/onboarding",
    "/fonctionnalites",
    "/mentions-legales",
    "/confidentialite",
    "/conditions-generales",
    "/retractation",
    "/cookies",
    "/api/",
  ];
  const isPublic = pathname === "/" || publicPrefixes.some((prefix) => pathname.startsWith(prefix));
  const hasSessionCookie =
    request.cookies.has(accessCookieName) || request.cookies.has(refreshCookieName);
  if (!isPublic && !hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?suite=${encodeURIComponent(`${pathname}${search}`)}`;
    return NextResponse.redirect(url);
  }

  const headers = new Headers(request.headers);
  headers.set("x-pathname", `${pathname}${search}`);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon-|images/|sw.js|offline.html|manifest.webmanifest).*)",
  ],
};
