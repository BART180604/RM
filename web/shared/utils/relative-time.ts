const minute = 60;
const hour = minute * 60;
const day = hour * 24;

/**
 * Temps relatif court pour un fil d'activité : jamais de durée inventée,
 * une date future (horloge décalée) est ramenée à « À l'instant ».
 */
export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Date indisponible";
  }
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < minute) {
    return "À l'instant";
  }
  if (seconds < hour) {
    return `Il y a ${Math.floor(seconds / minute)} min`;
  }
  if (seconds < day) {
    return `Il y a ${Math.floor(seconds / hour)} h`;
  }
  if (seconds < day * 7) {
    const days = Math.floor(seconds / day);
    return `Il y a ${days} j`;
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  }).format(date);
}
