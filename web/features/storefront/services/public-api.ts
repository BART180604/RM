/** Adresse serveur de l'API, jamais exposée au navigateur pour les secrets. */
export function publicApiUrl(): string {
  return (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000"
  );
}
