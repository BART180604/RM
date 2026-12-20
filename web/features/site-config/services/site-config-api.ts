import { publicApiUrl } from "@/features/storefront/services/public-api";

export type ApiSiteVersion = {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  templateId: string;
  themeId: string;
  note: string;
  document: unknown;
  createdByUserId: string | null;
  createdAt: string;
};

export type ApiSiteSnapshot = {
  draft: ApiSiteVersion | null;
  published: ApiSiteVersion | null;
};

async function readError(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as
    | { message?: unknown; error?: { message?: unknown } }
    | null;
  if (typeof data?.error?.message === "string") return data.error.message;
  if (typeof data?.message === "string") return data.message;
  return "Le service du site n'a pas pu répondre.";
}

export async function readSiteConfig(accessToken: string): Promise<ApiSiteSnapshot> {
  const response = await fetch(`${publicApiUrl()}/site/config`, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as ApiSiteSnapshot;
}

export async function saveSiteDraft(
  accessToken: string,
  input: { document: unknown; templateId: string; themeId: string; note?: string },
): Promise<{ versionId: string }> {
  const response = await fetch(`${publicApiUrl()}/site/config/draft`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as { versionId: string };
}

export async function publishSite(accessToken: string): Promise<{ versionId: string }> {
  const response = await fetch(`${publicApiUrl()}/site/config/publish`, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as { versionId: string };
}
