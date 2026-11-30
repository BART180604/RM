export function formatDate(value: string | null): string {
  if (!value) {
    return "Aucune date";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Date indisponible";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
