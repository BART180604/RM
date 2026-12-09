import { NextResponse, type NextRequest } from "next/server";
import {
  canManageTenant,
  readManagementSession,
} from "@/features/tenants/services/management-session";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

/**
 * Garde de l'aperçu privé, avant tout streaming : le public reçoit une vraie
 * redirection 307 vers la connexion, jamais un brouillon.
 *
 * La résolution par host (sous-domaines, domaines personnalisés) s'ajoutera
 * ici. Le 404 d'un slug inconnu reste rendu par l'application (page 404
 * stylée, `noindex`) : Next ne garantit un statut HTTP 404 qu'avant le début
 * du streaming, ce qui n'est pas l'objet de cette garde.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const match = /^\/r\/([^/]+)\/apercu(?:\/.*)?$/.exec(pathname);
  if (!match) {
    return NextResponse.next();
  }

  const tenant = await resolveTenantBySlug(decodeURIComponent(match[1]));
  if (!tenant) {
    return NextResponse.next();
  }

  const session = await readManagementSession();
  if (canManageTenant(session, tenant.tenantId)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/connexion";
  url.search = `?suite=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/r/:path*"],
};
